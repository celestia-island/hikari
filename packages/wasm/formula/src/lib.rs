//! hikari-wasm-formula — the HkDataTable formula engine.
//!
//! A side-effect-free expression evaluator (grammar: `formula.pest`).
//! The Vue `HkDataTable` hands a formula and one row's cells here and gets
//! back a typed value or a structured error; nothing about the host is
//! reachable from a formula — every function is in `FUNCTIONS`.
//!
//! Semantics follow the Feishu / Airtable mould this component imitates:
//!   - a missing or null cell is `Empty`, and `Empty` is CONTAGIOUS through
//!     arithmetic (so a half-filled row never reports a bogus `0`),
//!   - `+` adds numbers and concatenates strings; mixing them is a type error
//!     rather than a silent coercion (`&` is the explicit concatenator),
//!   - comparisons are only defined within one type family (number/number,
//!     string/string, bool/bool); anything else is a type error.

extern crate pest;
#[cfg(target_family = "wasm")]
extern crate wit_bindgen;

use pest::Parser;
use pest::error::ErrorVariant;
use pest_derive::Parser;
use std::collections::HashMap;
use std::fmt;

#[derive(Parser)]
#[grammar = "formula.pest"]
pub struct FormulaParser;

// ── value ─────────────────────────────────────────────────────────────────

#[derive(Debug, Clone, PartialEq)]
pub enum Value {
    Empty,
    Bool(bool),
    Number(f64),
    String(String),
}

impl Value {
    pub fn type_name(&self) -> &'static str {
        match self {
            Value::Empty => "empty",
            Value::Bool(_) => "boolean",
            Value::Number(_) => "number",
            Value::String(_) => "string",
        }
    }
}

impl fmt::Display for Value {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Value::Empty => write!(f, ""),
            Value::Bool(b) => write!(f, "{b}"),
            Value::Number(n) => write!(f, "{n}"),
            Value::String(s) => write!(f, "{s}"),
        }
    }
}

// ── error ─────────────────────────────────────────────────────────────────

#[derive(Debug, Clone, PartialEq)]
pub enum EvalError {
    /// The text does not parse. `message` is pest's rendering.
    Parse { message: String },
    /// `{{key}}` names a column the caller did not supply.
    UnknownColumn { key: String },
    /// `name(` is not in the whitelisted catalogue.
    UnknownFunction { name: String },
    /// Arity mismatch for a known function.
    Arity {
        name: String,
        expected: String,
        got: usize,
    },
    /// An operand has the wrong type for its operator.
    Type {
        expected: &'static str,
        got: &'static str,
    },
    /// A known function received a value it cannot handle (e.g. ABS of text).
    BadArgument { function: String, got: &'static str },
    /// Division by an exact zero.
    DivisionByZero,
}

impl EvalError {
    pub fn code(&self) -> &'static str {
        match self {
            EvalError::Parse { .. } => "parse",
            EvalError::UnknownColumn { .. } => "unknown-column",
            EvalError::UnknownFunction { .. } => "unknown-function",
            EvalError::Arity { .. } => "arity",
            EvalError::Type { .. } => "type",
            EvalError::BadArgument { .. } => "bad-argument",
            EvalError::DivisionByZero => "division-by-zero",
        }
    }

    pub fn detail(&self) -> String {
        match self {
            EvalError::Parse { message } => message.clone(),
            EvalError::UnknownColumn { key } => format!("{{{{{key}}}}}"),
            EvalError::UnknownFunction { name } => name.clone(),
            EvalError::Arity { expected, got, .. } => format!("expected {expected}, got {got}"),
            EvalError::Type { expected, got } => format!("expected {expected}, got {got}"),
            EvalError::BadArgument { got, .. } => (*got).to_string(),
            EvalError::DivisionByZero => String::new(),
        }
    }
}

impl fmt::Display for EvalError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(f, "{} ({})", self.code(), self.detail())
    }
}

// ── function catalogue ────────────────────────────────────────────────────

/// `(name, (min_arity, max_arity))`. `max_arity = None` means unbounded.
/// Every function a formula may call; anything else is `UnknownFunction`.
pub const FUNCTIONS: &[(&str, (usize, Option<usize>))] = &[
    ("SUM", (1, None)),
    ("AVERAGE", (1, None)),
    ("MIN", (1, None)),
    ("MAX", (1, None)),
    ("ROUND", (1, Some(2))),
    ("ABS", (1, Some(1))),
    ("IF", (3, Some(3))),
    ("AND", (1, None)),
    ("OR", (1, None)),
    ("NOT", (1, Some(1))),
    ("LEN", (1, Some(1))),
    ("UPPER", (1, Some(1))),
    ("LOWER", (1, Some(1))),
    ("TRIM", (1, Some(1))),
    ("CONCATENATE", (1, None)),
    ("ISBLANK", (1, Some(1))),
    ("COALESCE", (1, None)),
];

fn lookup_function(name: &str) -> Option<(usize, Option<usize>)> {
    FUNCTIONS
        .iter()
        .find(|(n, _)| n.eq_ignore_ascii_case(name))
        .map(|(_, a)| *a)
}

// ── public entry ──────────────────────────────────────────────────────────

/// Evaluate `formula` against one row. `cells` keys are column keys (without
/// braces). `None`/unit variants arrive as `Value::Empty`.
pub fn evaluate(formula: &str, cells: &HashMap<String, Value>) -> Result<Value, EvalError> {
    let pairs = FormulaParser::parse(Rule::expr, formula).map_err(|e| EvalError::Parse {
        message: render_parse_error(e),
    })?;
    eval(pairs.peek().expect("SOI rule always yields a pair"), cells)
}

fn render_parse_error(e: pest::error::Error<Rule>) -> String {
    match e.variant {
        ErrorVariant::ParsingError { positives, .. } => {
            let _ = positives;
            match e.location {
                pest::error::InputLocation::Pos(p) => format!("unexpected input at byte {p}"),
                pest::error::InputLocation::Span((s, e)) => {
                    format!("unexpected input at bytes {s}..{e}")
                }
            }
        }
        ErrorVariant::CustomError { message } => message,
    }
}

// ── evaluator ─────────────────────────────────────────────────────────────

/// Evaluate one node. Chains are folded left-to-right with the operator
/// text read from the chain's own `*_op` child, so `a - b + c` is
/// `(a - b) + c` and never mis-dispatches.
fn eval(pair: Pair<'_>, cells: &Cells) -> Result<Value, EvalError> {
    match pair.as_rule() {
        Rule::expr => eval(only(pair), cells),
        Rule::or_expr => fold_bool(pair, cells, false),
        Rule::and_expr => fold_bool(pair, cells, true),
        Rule::cmp_expr => {
            let mut it = pair.into_inner();
            let left = eval(it.next().expect("cmp has a left operand"), cells)?;
            match it.next() {
                None => Ok(left),
                Some(op) => compare(
                    op.as_str(),
                    left,
                    eval(it.next().expect("cmp op has a right operand"), cells)?,
                ),
            }
        }
        Rule::add_expr => fold_chain(pair, cells, add),
        Rule::mul_expr => fold_chain(pair, cells, mul),
        Rule::unary_expr => {
            let mut it = pair.into_inner();
            let first = it.next().expect("unary has a child");
            match first.as_rule() {
                Rule::unary_op => negate(
                    first.as_str(),
                    eval(it.next().expect("unary op has an operand"), cells)?,
                ),
                _ => eval(first, cells),
            }
        }
        Rule::pow_expr => {
            let mut it = pair.into_inner();
            let base = eval(it.next().expect("pow has a base"), cells)?;
            match it.next() {
                None => Ok(base),
                // Right-associative: the exponent is itself a unary_expr, so
                // `2 ^ -1` and `2 ^ 3 ^ 2` (= 2 ^ 9) both fall out of the grammar.
                Some(exp) => match (base, eval(exp, cells)?) {
                    (Value::Number(b), Value::Number(e)) => Ok(Value::Number(b.powf(e))),
                    (Value::Empty, _) | (_, Value::Empty) => Ok(Value::Empty),
                    (l, r) => Err(EvalError::Type {
                        expected: l.type_name(),
                        got: r.type_name(),
                    }),
                },
            }
        }
        Rule::postfix_expr => {
            let mut it = pair.into_inner();
            let base = eval(it.next().expect("postfix has a base"), cells)?;
            if it.next().is_none() {
                return Ok(base);
            }
            match base {
                Value::Number(n) => Ok(Value::Number(n / 100.0)),
                Value::Empty => Ok(Value::Empty),
                other => Err(EvalError::Type {
                    expected: "number",
                    got: other.type_name(),
                }),
            }
        }
        Rule::primary | Rule::paren | Rule::literal => eval(only(pair), cells),
        Rule::column => {
            let key = only(pair).as_str().to_string();
            // A supplied-but-Empty cell is a blank; a key the caller never
            // sent is a reference error — the two must not collapse.
            cells
                .get(&key)
                .cloned()
                .ok_or(EvalError::UnknownColumn { key })
        }
        Rule::boolean => Ok(Value::Bool(pair.as_str() == "true")),
        Rule::number => pair
            .as_str()
            .trim()
            .parse::<f64>()
            .map(Value::Number)
            .map_err(|_| EvalError::Parse {
                message: pair.as_str().to_string(),
            }),
        Rule::string => {
            let raw = pair.as_str();
            Ok(Value::String(raw[1..raw.len() - 1].to_string()))
        }
        Rule::func_call => {
            let mut it = pair.into_inner();
            let name = it
                .next()
                .expect("func_call names a function")
                .as_str()
                .to_ascii_uppercase();
            let arity = lookup_function(&name)
                .ok_or_else(|| EvalError::UnknownFunction { name: name.clone() })?;
            let args: Vec<Value> = it.map(|a| eval(a, cells)).collect::<Result<_, _>>()?;
            check_arity(&name, arity, args.len())?;
            call(&name, &args)
        }
        // Operator tokens are consumed by their chain's fold, never evaluated.
        r @ (Rule::add_op
        | Rule::mul_op
        | Rule::cmp_op
        | Rule::or_kw
        | Rule::and_kw
        | Rule::unary_op
        | Rule::key
        | Rule::ident
        | Rule::EOI
        | Rule::WHITESPACE
        | Rule::num_body
        | Rule::int_part
        | Rule::exp_part
        | Rule::ident_char
        | Rule::percent) => {
            unreachable!("rule {r:?} is a token")
        }
    }
}

type Cells = HashMap<String, Value>;
type Pair<'i> = pest::iterators::Pair<'i, Rule>;

fn only(pair: Pair<'_>) -> Pair<'_> {
    pair.into_inner()
        .next()
        .expect("a wrapper rule has exactly one child")
}

/// `a op b op c` for the arithmetic chains: operands and operator tokens
/// alternate as direct children of the chain node.
fn fold_chain(
    pair: Pair<'_>,
    cells: &Cells,
    op: fn(&str, Value, Value) -> Result<Value, EvalError>,
) -> Result<Value, EvalError> {
    let mut it = pair.into_inner();
    let mut acc = eval(it.next().expect("chain has a left operand"), cells)?;
    while let Some(tok) = it.next() {
        let o = tok.as_str();
        let rhs = eval(
            it.next().expect("an operator is followed by an operand"),
            cells,
        )?;
        acc = op(o, acc, rhs)?;
    }
    Ok(acc)
}

/// AND / OR chains. EVERY expression descends through `or_expr` and
/// `and_expr` even when it has no operator at all (`1` is an `or_expr`
/// wrapping one `and_expr`), so a single operand is passed through
/// UNCHANGED — coercing it to a bool here would turn every number into a
/// type error (measured: `1` -> "expected boolean, got number"). Only a
/// real chain applies boolean semantics, and it short-circuits: `false
/// AND x` is false even when `x` would be a type error, as in Feishu.
fn fold_bool(pair: Pair<'_>, cells: &Cells, is_and: bool) -> Result<Value, EvalError> {
    let children: Vec<Pair<'_>> = pair.into_inner().collect();
    let mut operands = children
        .iter()
        .filter(|c| !matches!(c.as_rule(), Rule::and_kw | Rule::or_kw));
    let first = eval(
        operands
            .next()
            .expect("bool chain has a left operand")
            .clone(),
        cells,
    )?;
    if operands.next().is_none() {
        return Ok(first);
    }
    // A real chain: every operand is now a boolean context.
    let operands = children
        .iter()
        .filter(|c| !matches!(c.as_rule(), Rule::and_kw | Rule::or_kw));
    let mut acc: Option<bool> = Some(truthy(first)?);
    for o in operands {
        if let Some(short) = acc {
            if is_and && !short {
                // Still walk the tail so a malformed remainder is reported.
                eval(o.clone(), cells)?;
                continue;
            }
            if !is_and && short {
                eval(o.clone(), cells)?;
                continue;
            }
        }
        acc = Some(truthy(eval(o.clone(), cells)?)?);
    }
    Ok(Value::Bool(acc.unwrap_or(false)))
}

fn truthy(v: Value) -> Result<bool, EvalError> {
    match v {
        Value::Bool(b) => Ok(b),
        Value::Empty => Ok(false),
        other => Err(EvalError::Type {
            expected: "boolean",
            got: other.type_name(),
        }),
    }
}

fn add(op: &str, l: Value, r: Value) -> Result<Value, EvalError> {
    match op {
        "&" => {
            // & is the explicit concatenator: it stringifies whatever it is given.
            if !matches!((&l, &r), (Value::Empty, _) | (_, Value::Empty)) {
                return Ok(Value::String(l.to_string() + &r.to_string()));
            }
            Ok(Value::Empty)
        }
        "+" => match (&l, &r) {
            (Value::Number(a), Value::Number(b)) => Ok(Value::Number(a + b)),
            (Value::String(a), Value::String(b)) => Ok(Value::String(a.clone() + b)),
            (Value::Empty, x) | (x, Value::Empty) => Ok(x.clone()),
            (l, r) => Err(EvalError::Type {
                expected: l.type_name(),
                got: r.type_name(),
            }),
        },
        "-" => match (&l, &r) {
            (Value::Number(a), Value::Number(b)) => Ok(Value::Number(a - b)),
            (Value::Empty, _) | (_, Value::Empty) => Ok(Value::Empty),
            (l, r) => Err(EvalError::Type {
                expected: l.type_name(),
                got: r.type_name(),
            }),
        },
        _ => unreachable!("add chain carries only + - &"),
    }
}

fn mul(op: &str, l: Value, r: Value) -> Result<Value, EvalError> {
    let (Value::Number(a), Value::Number(b)) = (&l, &r) else {
        return match (l, r) {
            (Value::Empty, _) | (_, Value::Empty) => Ok(Value::Empty),
            (l, r) => Err(EvalError::Type {
                expected: l.type_name(),
                got: r.type_name(),
            }),
        };
    };
    let (a, b) = (*a, *b);
    match op {
        "*" => Ok(Value::Number(a * b)),
        "/" => divide(a, b),
        "%" => {
            if b == 0.0 {
                Err(EvalError::DivisionByZero)
            } else {
                Ok(Value::Number(a % b))
            }
        }
        _ => unreachable!("mul chain carries only * / %"),
    }
}

fn divide(a: f64, b: f64) -> Result<Value, EvalError> {
    if b == 0.0 {
        Err(EvalError::DivisionByZero)
    } else {
        Ok(Value::Number(a / b))
    }
}

fn negate(op: &str, v: Value) -> Result<Value, EvalError> {
    match (op, v) {
        (_, Value::Empty) => Ok(Value::Empty),
        ("-", Value::Number(n)) => Ok(Value::Number(-n)),
        ("+", n @ Value::Number(_)) => Ok(n),
        ("!", Value::Bool(b)) => Ok(Value::Bool(!b)),
        (_, other) => Err(EvalError::Type {
            expected: "number",
            got: other.type_name(),
        }),
    }
}

fn compare(op: &str, l: Value, r: Value) -> Result<Value, EvalError> {
    use Value::*;
    let mixed = || EvalError::Type {
        expected: l.type_name(),
        got: r.type_name(),
    };
    if matches!(l, Empty) || matches!(r, Empty) {
        return Ok(Empty);
    }
    let out = match (&l, &r) {
        (Number(a), Number(b)) => cmp_ord(op, a.partial_cmp(b)),
        (String(a), String(b)) => cmp_ord(op, Some(a.cmp(b))),
        (Bool(a), Bool(b)) => match op {
            "==" => a == b,
            "!=" => a != b,
            _ => return Err(mixed()),
        },
        _ => return Err(mixed()),
    };
    Ok(Bool(out))
}

fn cmp_ord(op: &str, ord: Option<std::cmp::Ordering>) -> bool {
    use std::cmp::Ordering::*;
    match (op, ord) {
        ("==", Some(Equal)) | ("==", None) => true,
        ("!=", o) => !matches!(o, Some(Equal) | None),
        ("<", Some(Less)) => true,
        (">", Some(Greater)) => true,
        ("<=", Some(Less) | Some(Equal)) => true,
        (">=", Some(Greater) | Some(Equal)) => true,
        _ => false,
    }
}

fn check_arity(
    name: &str,
    (min, max): (usize, Option<usize>),
    got: usize,
) -> Result<(), EvalError> {
    if got >= min && max.is_none_or(|m| got <= m) {
        return Ok(());
    }
    let expected = match max {
        Some(m) if m == min => min.to_string(),
        Some(m) => format!("{min}..{m}"),
        None => format!("at least {min}"),
    };
    Err(EvalError::Arity {
        name: name.to_string(),
        expected,
        got,
    })
}

fn call(name: &str, args: &[Value]) -> Result<Value, EvalError> {
    let bad = |v: &Value| EvalError::BadArgument {
        function: name.to_string(),
        got: v.type_name(),
    };
    // Feishu's aggregates skip blanks rather than failing on them.
    let numbers = |args: &[Value]| -> Result<Vec<f64>, EvalError> {
        args.iter()
            .filter(|v| !matches!(v, Value::Empty))
            .map(|v| match v {
                Value::Number(n) => Ok(*n),
                other => Err(bad(other)),
            })
            .collect()
    };
    match name {
        "SUM" => Ok(Value::Number(numbers(args)?.iter().sum())),
        "AVERAGE" => {
            let n = numbers(args)?;
            if n.is_empty() {
                Ok(Value::Empty)
            } else {
                Ok(Value::Number(n.iter().sum::<f64>() / n.len() as f64))
            }
        }
        "MIN" => Ok(numbers(args)?
            .into_iter()
            .reduce(f64::min)
            .map(Value::Number)
            .unwrap_or(Value::Empty)),
        "MAX" => Ok(numbers(args)?
            .into_iter()
            .reduce(f64::max)
            .map(Value::Number)
            .unwrap_or(Value::Empty)),
        "ROUND" => {
            let digits = match args.get(1) {
                None | Some(Value::Empty) => 0,
                Some(Value::Number(d)) => *d as i32,
                Some(other) => return Err(bad(other)),
            };
            match &args[0] {
                Value::Number(n) => {
                    let f = 10f64.powi(digits);
                    Ok(Value::Number((n * f).round() / f))
                }
                Value::Empty => Ok(Value::Empty),
                other => Err(bad(other)),
            }
        }
        "ABS" => match &args[0] {
            Value::Number(n) => Ok(Value::Number(n.abs())),
            Value::Empty => Ok(Value::Empty),
            other => Err(bad(other)),
        },
        "IF" => {
            let c = truthy(args[0].clone())?;
            Ok(if c { args[1].clone() } else { args[2].clone() })
        }
        "AND" => {
            let mut acc = true;
            for a in args {
                acc = acc && truthy(a.clone())?;
            }
            Ok(Value::Bool(acc))
        }
        "OR" => {
            let mut acc = false;
            for a in args {
                acc = acc || truthy(a.clone())?;
            }
            Ok(Value::Bool(acc))
        }
        "NOT" => Ok(Value::Bool(!truthy(args[0].clone())?)),
        "LEN" => match &args[0] {
            Value::String(s) => Ok(Value::Number(s.chars().count() as f64)),
            Value::Empty => Ok(Value::Number(0.0)),
            other => Err(bad(other)),
        },
        "UPPER" | "LOWER" | "TRIM" => match &args[0] {
            Value::String(s) => Ok(Value::String(match name {
                "UPPER" => s.to_uppercase(),
                "LOWER" => s.to_lowercase(),
                _ => s.trim().to_string(),
            })),
            Value::Empty => Ok(Value::String(String::new())),
            other => Err(bad(other)),
        },
        "CONCATENATE" => {
            let mut out = String::new();
            for a in args {
                if !matches!(a, Value::Empty) {
                    out.push_str(&a.to_string());
                }
            }
            Ok(Value::String(out))
        }
        "ISBLANK" => Ok(Value::Bool(matches!(args[0], Value::Empty))),
        "COALESCE" => Ok(args
            .iter()
            .find(|v| !matches!(v, Value::Empty))
            .cloned()
            .unwrap_or(Value::Empty)),
        _ => Err(EvalError::UnknownFunction {
            name: name.to_string(),
        }),
    }
}

// ── wit export ────────────────────────────────────────────────────────────

#[cfg(target_family = "wasm")]
wit_bindgen::generate!({ path: "wit", world: "formula" });

/// Bindings glue: the component's `eval` world function. Kept in one
/// block so the `export!` sits next to the interface it implements.
#[cfg(target_family = "wasm")]
mod bindings {
    use super::*;
    use crate::{Cell, EvalOutcome, Formula};

    fn from_cell(c: Cell) -> Value {
        match c {
            Cell::Empty => Value::Empty,
            Cell::Bool(b) => Value::Bool(b),
            Cell::Number(n) => Value::Number(n),
            Cell::String(s) => Value::String(s),
        }
    }

    fn to_cell(v: Value) -> Cell {
        match v {
            Value::Empty => Cell::Empty,
            Value::Bool(b) => Cell::Bool(b),
            Value::Number(n) => Cell::Number(n),
            Value::String(s) => Cell::String(s),
        }
    }

    impl Formula for Component {
        fn eval(formula: String, cells: Vec<(String, Cell)>) -> EvalOutcome {
            let map: Cells = cells.into_iter().map(|(k, c)| (k, from_cell(c))).collect();
            match super::evaluate(&formula, &map) {
                Ok(v) => EvalOutcome {
                    ok: true,
                    code: String::new(),
                    detail: String::new(),
                    value: Some(to_cell(v)),
                },
                Err(e) => EvalOutcome {
                    ok: false,
                    code: e.code().to_string(),
                    detail: e.detail(),
                    value: None,
                },
            }
        }
    }
}

#[cfg(target_family = "wasm")]
use bindings::Component as _;

#[cfg(target_family = "wasm")]
wit_bindgen::export!(Formula);

// ── tests ─────────────────────────────────────────────────────────────────

#[cfg(test)]
mod tests {
    use super::*;

    fn cells(pairs: &[(&str, Value)]) -> Cells {
        pairs
            .iter()
            .map(|(k, v)| ((*k).to_string(), v.clone()))
            .collect()
    }

    fn ok(formula: &str, c: &Cells) -> Value {
        evaluate(formula, c).unwrap_or_else(|e| panic!("{formula} -> {e}"))
    }

    fn err(formula: &str, c: &Cells) -> EvalError {
        evaluate(formula, c).expect_err(formula)
    }

    fn n(x: f64) -> Value {
        Value::Number(x)
    }

    fn s(x: &str) -> Value {
        Value::String(x.to_string())
    }

    // ── literals ──
    #[test]
    fn literals() {
        let c = cells(&[]);
        assert_eq!(ok("1", &c), n(1.0));
        assert_eq!(ok("0", &c), n(0.0));
        assert_eq!(ok("0.5", &c), n(0.5));
        assert_eq!(ok("1e3", &c), n(1000.0));
        assert_eq!(ok("1.5e-2", &c), n(0.015));
        assert_eq!(ok("true", &c), Value::Bool(true));
        assert_eq!(ok("\"hi\"", &c), s("hi"));
    }

    #[test]
    fn leading_zero_number_is_rejected() {
        // `007` is two tokens (`0` then `07`), not one number: the grammar
        // pins the spreadsheet convention so `007` cannot be read as 7.
        let c = cells(&[]);
        assert!(matches!(err("007", &c), EvalError::Parse { .. }));
    }

    // ── columns ──
    #[test]
    fn column_reference() {
        let c = cells(&[("price", n(10.0))]);
        assert_eq!(ok("{{price}}", &c), n(10.0));
    }

    #[test]
    fn unknown_column_is_an_error_but_blank_is_a_value() {
        let c = cells(&[("blank", Value::Empty)]);
        assert_eq!(ok("{{blank}}", &c), Value::Empty);
        assert_eq!(
            err("{{missing}}", &c),
            EvalError::UnknownColumn {
                key: "missing".into()
            }
        );
    }

    // ── arithmetic & precedence ──
    #[test]
    fn precedence_and_left_assoc() {
        let c = cells(&[]);
        assert_eq!(ok("1 + 2 * 3", &c), n(7.0));
        assert_eq!(ok("(1 + 2) * 3", &c), n(9.0));
        assert_eq!(ok("10 - 4 - 3", &c), n(3.0));
        assert_eq!(ok("2 ^ 3 ^ 2", &c), n(512.0));
        assert_eq!(ok("-2 ^ 2", &c), n(-4.0));
        assert_eq!(ok("50%", &c), n(0.5));
    }

    #[test]
    fn division_by_zero_is_reported_not_infinity() {
        let c = cells(&[]);
        assert_eq!(err("1 / 0", &c), EvalError::DivisionByZero);
        assert_eq!(err("5 % 0", &c), EvalError::DivisionByZero);
    }

    #[test]
    fn blank_is_contagious_through_arithmetic() {
        let c = cells(&[("a", Value::Empty), ("b", n(2.0))]);
        assert_eq!(ok("{{a}} * {{b}}", &c), Value::Empty);
        assert_eq!(ok("{{a}} - {{b}}", &c), Value::Empty);
        // ...but PLUS treats a blank as the identity (Feishu: a blank cell
        // reads as 0 text, so `blank + 2` is 2 — either side, either order).
        assert_eq!(ok("{{a}} + {{b}}", &c), n(2.0));
        assert_eq!(ok("{{b}} + {{a}}", &c), n(2.0));
    }

    #[test]
    fn mixed_types_are_type_errors_not_coercions() {
        let c = cells(&[("t", s("x")), ("n", n(1.0)), ("b", Value::Bool(true))]);
        assert!(matches!(err("{{t}} + {{n}}", &c), EvalError::Type { .. }));
        assert!(matches!(err("{{n}} * {{b}}", &c), EvalError::Type { .. }));
        assert!(matches!(err("{{t}} < {{n}}", &c), EvalError::Type { .. }));
        assert_eq!(ok("{{t}} & {{n}}", &c), s("x1"));
        assert_eq!(ok("\"a\" + \"b\"", &c), s("ab"));
    }

    // ── comparison & logic ──
    #[test]
    fn comparison_stays_within_a_type() {
        let c = cells(&[]);
        assert_eq!(ok("1 < 2", &c), Value::Bool(true));
        assert_eq!(ok("\"b\" >= \"a\"", &c), Value::Bool(true));
        assert_eq!(ok("true != false", &c), Value::Bool(true));
        assert!(matches!(err("true < false", &c), EvalError::Type { .. }));
    }

    #[test]
    fn boolean_operators_short_circuit() {
        let c = cells(&[("b", Value::Bool(false)), ("t", s("oops"))]);
        assert_eq!(ok("{{b}} AND {{t}}", &c), Value::Bool(false));
        assert_eq!(ok("true OR {{t}}", &c), Value::Bool(true));
        // ...but the operands are still VALIDATED when they are reached.
        assert!(matches!(err("{{t}} AND {{b}}", &c), EvalError::Type { .. }));
    }

    #[test]
    fn comparison_against_blank_is_blank() {
        let c = cells(&[("a", Value::Empty)]);
        assert_eq!(ok("{{a}} == 1", &c), Value::Empty);
    }

    // ── functions ──
    #[test]
    fn aggregate_functions_skip_blanks() {
        let c = cells(&[("a", n(1.0)), ("b", Value::Empty), ("c", n(3.0))]);
        assert_eq!(ok("SUM({{a}}, {{b}}, {{c}})", &c), n(4.0));
        assert_eq!(ok("AVERAGE({{a}}, {{c}})", &c), n(2.0));
        assert_eq!(ok("MIN({{a}}, {{c}})", &c), n(1.0));
        assert_eq!(ok("MAX({{a}}, {{c}})", &c), n(3.0));
    }

    #[test]
    fn scalar_functions() {
        let c = cells(&[("name", s(" Ada "))]);
        assert_eq!(ok("ROUND(1.2345, 2)", &c), n(1.23));
        assert_eq!(ok("ABS(-3)", &c), n(3.0));
        assert_eq!(ok("IF(1 > 2, \"y\", \"n\")", &c), s("n"));
        assert_eq!(ok("LEN({{name}})", &c), n(5.0));
        assert_eq!(ok("UPPER(TRIM({{name}}))", &c), s("ADA"));
        assert_eq!(ok("LOWER(\"Ab\")", &c), s("ab"));
        assert_eq!(ok("CONCATENATE(\"a\", 1, \"b\")", &c), s("a1b"));
        assert_eq!(ok("ISBLANK({{name}})", &c), Value::Bool(false));
    }

    #[test]
    fn coalesce_takes_the_first_non_blank() {
        let c = cells(&[("a", Value::Empty), ("b", n(7.0))]);
        assert_eq!(ok("COALESCE({{a}}, {{b}})", &c), n(7.0));
    }

    #[test]
    fn unknown_function_and_arity_are_distinct_errors() {
        let c = cells(&[]);
        assert_eq!(
            err("EXEC(1)", &c),
            EvalError::UnknownFunction {
                name: "EXEC".into()
            }
        );
        assert!(
            matches!(err("ABS()", &c), EvalError::Arity { name, expected, got: 0 } if name == "ABS" && expected == "1")
        );
        assert!(matches!(err("IF(1, 2)", &c), EvalError::Arity { .. }));
        assert!(matches!(
            err("ABS(\"x\")", &c),
            EvalError::BadArgument { .. }
        ));
    }

    #[test]
    fn functions_are_case_insensitive() {
        let c = cells(&[]);
        assert_eq!(ok("sum(1, 2)", &c), n(3.0));
        assert_eq!(ok("Sum(1, 2)", &c), n(3.0));
    }

    // ── surface ──
    #[test]
    fn error_codes_are_stable_tags() {
        let c = cells(&[]);
        assert_eq!(err("{{x}}", &c).code(), "unknown-column");
        assert_eq!(err("EXEC(1)", &c).code(), "unknown-function");
        assert_eq!(err("1 / 0", &c).code(), "division-by-zero");
        assert_eq!(
            EvalError::UnknownColumn { key: "k".into() }.detail(),
            "{{k}}"
        );
    }

    #[test]
    fn the_catalogue_has_no_duplicates() {
        let mut names: Vec<&str> = FUNCTIONS.iter().map(|(n, _)| *n).collect();
        names.sort_unstable();
        let before = names.len();
        names.dedup();
        assert_eq!(before, names.len());
    }

    // ── pins added by the mutation review (three holes it found) ──
    #[test]
    fn binary_modulo_with_a_nonzero_divisor() {
        // The `%` suffix must not steal a REAL modulo: all three spacings
        // parse and `7 % 3` is 1, never 0.07.
        let c = cells(&[]);
        assert_eq!(ok("7 % 3", &c), n(1.0));
        assert_eq!(ok("7%3", &c), n(1.0));
        assert_eq!(ok("7 %3", &c), n(1.0));
        assert_eq!(ok("-7 % 3", &c), n(-1.0));
        // A trailing space keeps the percent reading (`50 %` is 0.5).
        assert_eq!(ok("50 %", &c), n(0.5));
        assert_eq!(ok("(7)%", &c), n(0.07));
    }

    #[test]
    fn keyword_operators_accept_every_operand_shape() {
        // or_kw / and_kw are atomic for exactly this: the negative
        // lookahead after the keyword must not be eaten by whitespace, or
        // the operand's first letter is read as the keyword's tail.
        let c = cells(&[]);
        assert_eq!(ok("true OR sum(1, 2) == 3", &c), Value::Bool(true));
        assert_eq!(ok("true OR false", &c), Value::Bool(true));
        assert_eq!(ok("false AND true", &c), Value::Bool(false));
        // Precedence: AND binds tighter than OR.
        assert_eq!(ok("false OR true AND true", &c), Value::Bool(true));
        assert_eq!(ok("true OR false AND false", &c), Value::Bool(true));
    }

    #[test]
    fn boolean_functions_mirror_the_keywords_without_short_circuit() {
        // AND()/OR()/NOT() are FUNCTIONS: every argument is evaluated
        // eagerly, so a type error anywhere is reported even when a
        // short-circuit would have skipped it.
        let c = cells(&[]);
        assert_eq!(ok("AND(true, true)", &c), Value::Bool(true));
        assert_eq!(ok("AND(true, false)", &c), Value::Bool(false));
        assert_eq!(ok("OR(false, false)", &c), Value::Bool(false));
        assert_eq!(ok("OR(false, true)", &c), Value::Bool(true));
        assert_eq!(ok("NOT(true)", &c), Value::Bool(false));
        assert_eq!(ok("NOT(false)", &c), Value::Bool(true));
        // A blank argument is falsy, not an error.
        assert_eq!(ok("AND(ISBLANK(1), true)", &c), Value::Bool(false));
    }
}
