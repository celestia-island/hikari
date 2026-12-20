//! hikari-wasm-formula — the HkDataTable formula engine.
//!
//! A side-effect-free expression evaluator (grammar: `formula.pest`).
//! The Vue `HkDataTable` hands a formula and one row's cells here and gets
//! back a typed value or a structured error; nothing about the host is
//! reachable from a formula — every function is in `FUNCTIONS`.
//!
//! Semantics follow the Feishu / Airtable mould this component imitates:
//!   - a cell the caller sends as `Empty` is a blank (a key the caller never
//!     sends is an error, never a blank), and `Empty` is CONTAGIOUS through
//!     `-` `*` `/` `%` and every comparison (so a half-filled row never
//!     reports a bogus `0`) — but NOT through `+`, which reads a blank as
//!     the identity (`blank + 2` is 2), nor through `&` / `CONCATENATE`,
//!     which read it as the empty string (`"s" & {{blank}}` is `"s"`);
//!   - `+` adds numbers and concatenates strings; mixing them is a type error
//!     rather than a silent coercion (`&` is the explicit concatenator and
//!     stringifies whatever it is given);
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
    /// The text does not parse. `message` names where and what was expected.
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
    /// An operand has the wrong type for its operator. `expected` names what
    /// the OPERATOR needs — never the operand's own type (an earlier version
    /// reported `expected string, got string` for `"a" - "b"`).
    Type {
        expected: &'static str,
        got: &'static str,
    },
    /// A known function received a value it cannot handle.
    BadArgument { function: String, got: &'static str },
    /// Division by an exact zero.
    DivisionByZero,
    /// The formula nests deeper than [`MAX_DEPTH`]; reported instead of
    /// overflowing the (much smaller) wasm stack.
    TooDeep { limit: usize },
}

impl EvalError {
    /// A `Type` error whose `expected` is the operator's requirement and
    /// whose `got` is the operand that failed to meet it.
    fn type_mismatch(expected: &'static str, l: &Value, r: &Value) -> Self {
        // Name the operand that is NOT of the expected family; when both are
        // (an operator the type does not support), the right one stands in.
        let families: Vec<&str> = expected.split(" or ").collect();
        let l_ok = families.contains(&l.type_name());
        let r_ok = families.contains(&r.type_name());
        let got = match (l_ok, r_ok) {
            (false, _) => l.type_name(),
            (true, false) => r.type_name(),
            (true, true) => r.type_name(),
        };
        EvalError::Type { expected, got }
    }

    pub fn code(&self) -> &'static str {
        match self {
            EvalError::Parse { .. } => "parse",
            EvalError::UnknownColumn { .. } => "unknown-column",
            EvalError::UnknownFunction { .. } => "unknown-function",
            EvalError::Arity { .. } => "arity",
            EvalError::Type { .. } => "type",
            EvalError::BadArgument { .. } => "bad-argument",
            EvalError::DivisionByZero => "division-by-zero",
            EvalError::TooDeep { .. } => "too-deep",
        }
    }

    pub fn detail(&self) -> String {
        match self {
            EvalError::Parse { message } => message.clone(),
            EvalError::UnknownColumn { key } => {
                format!("{{{{{key}}}}} is not a column of this row")
            }
            EvalError::UnknownFunction { name } => format!("{name} is not a known function"),
            EvalError::Arity {
                name,
                expected,
                got,
            } => format!("{name} takes {expected} argument(s), got {got}"),
            EvalError::Type { expected, got } => format!("expected {expected}, got {got}"),
            EvalError::BadArgument { function, got } => format!("{function} cannot take a {got}"),
            EvalError::DivisionByZero => "division by zero".to_string(),
            EvalError::TooDeep { limit } => format!("formula nests deeper than {limit} levels"),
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

/// The deepest nesting `evaluate` descends before giving up. The pest
/// parser has its own (larger) limit; this one exists because the EVALUATOR
/// recurses over the tree it is handed and a wasm guest's stack is far
/// smaller than a host's (measured on the host: 2000 nested parens abort
/// the process). It sits BELOW pest's own parser stack limit so a formula is
/// never accepted by the parser only to be refused here. Past the limit the
/// engine reports `too-deep` instead.
pub const MAX_DEPTH: usize = 256;

type Cells = HashMap<String, Value>;
type Pair<'i> = pest::iterators::Pair<'i, Rule>;

/// Evaluate `formula` against one row. `cells` keys are column keys (without
/// braces). A key the caller did not send is an error; a sent `Empty` is a
/// blank value.
pub fn evaluate(formula: &str, cells: &Cells) -> Result<Value, EvalError> {
    let pairs = FormulaParser::parse(Rule::expr, formula).map_err(|e| EvalError::Parse {
        message: render_parse_error(e),
    })?;
    eval(
        pairs.peek().expect("SOI rule always yields a pair"),
        cells,
        0,
    )
}

fn render_parse_error(e: pest::error::Error<Rule>) -> String {
    match e.variant {
        ErrorVariant::ParsingError { positives, .. } => {
            let where_ = match e.location {
                pest::error::InputLocation::Pos(p) => format!("byte {p}"),
                pest::error::InputLocation::Span((s, e)) => format!("bytes {s}..{e}"),
            };
            let mut expected: Vec<&str> = positives.iter().map(|r| rule_name(r)).collect();
            expected.sort_unstable();
            expected.dedup();
            format!(
                "unexpected input at {where_}; expected one of {}",
                expected.join(", ")
            )
        }
        ErrorVariant::CustomError { message } => message,
    }
}

/// A grammar rule's reader-facing name, for parse errors.
fn rule_name(r: &Rule) -> &'static str {
    match r {
        Rule::EOI => "end of formula",
        Rule::expr
        | Rule::or_expr
        | Rule::and_expr
        | Rule::cmp_expr
        | Rule::add_expr
        | Rule::mul_expr
        | Rule::unary_expr
        | Rule::pow_expr
        | Rule::postfix_expr
        | Rule::primary
        | Rule::literal => "an operand",
        Rule::column => "{{column}}",
        Rule::number => "number",
        Rule::string => "string",
        Rule::boolean => "true/false",
        Rule::func_call => "function call",
        Rule::paren => "(",
        Rule::add_op => "+ - &",
        Rule::mul_op => "* / %",
        Rule::cmp_op => "== != < > <= >=",
        Rule::or_kw => "OR",
        Rule::and_kw => "AND",
        Rule::unary_op => "- + !",
        _ => "an operand",
    }
}

// ── evaluator ─────────────────────────────────────────────────────────────

/// Evaluate one node. Chains fold left-to-right with the operator text read
/// from the chain's own `*_op` child, so `a - b + c` is `(a - b) + c`.
fn eval(pair: Pair<'_>, cells: &Cells, depth: usize) -> Result<Value, EvalError> {
    if depth > MAX_DEPTH {
        return Err(EvalError::TooDeep { limit: MAX_DEPTH });
    }
    let d = depth + 1;
    match pair.as_rule() {
        Rule::expr => eval(only(pair), cells, d),
        Rule::or_expr => fold_bool(pair, cells, false, d),
        Rule::and_expr => fold_bool(pair, cells, true, d),
        Rule::cmp_expr => {
            let mut it = pair.into_inner();
            let left = eval(it.next().expect("cmp has a left operand"), cells, d)?;
            match it.next() {
                None => Ok(left),
                Some(op) => compare(
                    op.as_str(),
                    left,
                    eval(it.next().expect("cmp op has a right operand"), cells, d)?,
                ),
            }
        }
        Rule::add_expr => fold_chain(pair, cells, d, add),
        Rule::mul_expr => fold_chain(pair, cells, d, mul),
        Rule::unary_expr => {
            let mut it = pair.into_inner();
            let first = it.next().expect("unary has a child");
            match first.as_rule() {
                Rule::unary_op => negate(
                    first.as_str(),
                    eval(it.next().expect("unary op has an operand"), cells, d)?,
                ),
                _ => eval(first, cells, d),
            }
        }
        Rule::pow_expr => {
            let mut it = pair.into_inner();
            let base = eval(it.next().expect("pow has a base"), cells, d)?;
            match it.next() {
                None => Ok(base),
                Some(exp) => match (base, eval(exp, cells, d)?) {
                    (Value::Number(b), Value::Number(e)) => Ok(Value::Number(b.powf(e))),
                    (Value::Empty, _) | (_, Value::Empty) => Ok(Value::Empty),
                    (l, r) => Err(EvalError::type_mismatch("number", &l, &r)),
                },
            }
        }
        Rule::postfix_expr => {
            let mut it = pair.into_inner();
            let base = eval(it.next().expect("postfix has a base"), cells, d)?;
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
        Rule::primary | Rule::paren | Rule::literal => eval(only(pair), cells, d),
        Rule::column => {
            let key = only(pair).as_str().to_string();
            cells
                .get(&key)
                .cloned()
                .ok_or(EvalError::UnknownColumn { key })
        }
        Rule::boolean => Ok(Value::Bool(pair.as_str() == "true")),
        Rule::number => pair
            .as_str()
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
            let arg_nodes: Vec<Pair<'_>> = it.collect();
            check_arity(&name, arity, arg_nodes.len())?;
            // IF is LAZY — one branch is chosen, the other never evaluated —
            // the one guard a table author relies on: `IF(b == 0, 0, a / b)`.
            if name == "IF" {
                let c = truthy(eval(arg_nodes[0].clone(), cells, d)?)?;
                return eval(arg_nodes[if c { 1 } else { 2 }].clone(), cells, d);
            }
            let args: Vec<Value> = arg_nodes
                .iter()
                .map(|a| eval(a.clone(), cells, d))
                .collect::<Result<_, _>>()?;
            call(&name, &args)
        }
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
        | Rule::percent
        | Rule::operand_start) => {
            unreachable!("rule {r:?} is a token")
        }
    }
}

fn only(pair: Pair<'_>) -> Pair<'_> {
    pair.into_inner()
        .next()
        .expect("a wrapper rule has exactly one child")
}

fn fold_chain(
    pair: Pair<'_>,
    cells: &Cells,
    depth: usize,
    op: fn(&str, Value, Value) -> Result<Value, EvalError>,
) -> Result<Value, EvalError> {
    let mut it = pair.into_inner();
    let mut acc = eval(it.next().expect("chain has a left operand"), cells, depth)?;
    while let Some(tok) = it.next() {
        let o = tok.as_str();
        let rhs = eval(
            it.next().expect("an operator is followed by an operand"),
            cells,
            depth,
        )?;
        acc = op(o, acc, rhs)?;
    }
    Ok(acc)
}

/// AND / OR chains. EVERY expression descends through `or_expr` and
/// `and_expr` even with no operator (`1` is an `or_expr` wrapping one
/// `and_expr`), so a single operand passes through UNCHANGED. A real chain
/// short-circuits LAZILY — the tail is never evaluated once the result is
/// known, so `false AND (1/0)` is `false`, not a division error (the Feishu
/// reading, and the one a guard expression depends on). Each operand is
/// evaluated EXACTLY ONCE: an earlier version re-evaluated the head on the
/// chain path, which doubled the work per nesting level (a 268-char formula
/// took 18s; 400 would freeze a browser tab).
fn fold_bool(
    pair: Pair<'_>,
    cells: &Cells,
    is_and: bool,
    depth: usize,
) -> Result<Value, EvalError> {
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
        depth,
    )?;
    let Some(second) = operands.next() else {
        return Ok(first);
    };
    let mut acc = truthy(first)?;
    for o in std::iter::once(second).chain(operands) {
        if is_and && !acc {
            return Ok(Value::Bool(false));
        }
        if !is_and && acc {
            return Ok(Value::Bool(true));
        }
        acc = truthy(eval(o.clone(), cells, depth)?)?;
    }
    Ok(Value::Bool(acc))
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
            // & stringifies whatever it is given; a blank reads as the empty
            // string, so `"s" & {{blank}}` is "s" (never Empty).
            Ok(Value::String(l.to_string() + &r.to_string()))
        }
        "+" => match (&l, &r) {
            (Value::Number(a), Value::Number(b)) => Ok(Value::Number(a + b)),
            (Value::String(a), Value::String(b)) => Ok(Value::String(a.clone() + b)),
            (Value::Empty, x) | (x, Value::Empty) => Ok(x.clone()),
            (l, r) => Err(EvalError::type_mismatch("number or string", l, r)),
        },
        "-" => match (&l, &r) {
            (Value::Number(a), Value::Number(b)) => Ok(Value::Number(a - b)),
            (Value::Empty, _) | (_, Value::Empty) => Ok(Value::Empty),
            (l, r) => Err(EvalError::type_mismatch("number", l, r)),
        },
        _ => unreachable!("add chain carries only + - &"),
    }
}

fn mul(op: &str, l: Value, r: Value) -> Result<Value, EvalError> {
    let (Value::Number(a), Value::Number(b)) = (&l, &r) else {
        return match (&l, &r) {
            (Value::Empty, _) | (_, Value::Empty) => Ok(Value::Empty),
            (l, r) => Err(EvalError::type_mismatch("number", l, r)),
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
        (op, other) => Err(EvalError::Type {
            expected: if op == "!" { "boolean" } else { "number" },
            got: other.type_name(),
        }),
    }
}

fn compare(op: &str, l: Value, r: Value) -> Result<Value, EvalError> {
    use Value::*;
    if matches!(l, Empty) || matches!(r, Empty) {
        return Ok(Empty);
    }
    let ord = match (&l, &r) {
        (Number(a), Number(b)) => a.partial_cmp(b),
        (String(a), String(b)) => Some(a.cmp(b)),
        (Bool(a), Bool(b)) if op == "==" => return Ok(Bool(a == b)),
        (Bool(a), Bool(b)) if op == "!=" => return Ok(Bool(a != b)),
        (l, r) => return Err(EvalError::type_mismatch("two values of one type", l, r)),
    };
    Ok(Bool(cmp_ord(op, ord)))
}

/// NaN (an unordered comparison) equals NOTHING — not even itself — and is
/// unequal to everything: the IEEE reading a spreadsheet author expects.
fn cmp_ord(op: &str, ord: Option<std::cmp::Ordering>) -> bool {
    use std::cmp::Ordering::*;
    match (op, ord) {
        ("==", Some(Equal)) => true,
        ("!=", o) => !matches!(o, Some(Equal)),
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
        "SUM" => {
            let n = numbers(args)?;
            // An all-blank SUM is 0 (the empty-sum identity), never the
            // `-0.0` f64's `sum()` yields for an empty iterator.
            Ok(Value::Number(n.into_iter().fold(0.0, |a, b| a + b)))
        }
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
                Some(Value::Number(d)) if d.is_finite() && d.abs() <= 100.0 => *d as i32,
                Some(Value::Number(_)) => {
                    return Err(EvalError::BadArgument {
                        function: name.to_string(),
                        got: "digit count beyond +/-100",
                    });
                }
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
mod bindings {
    use super::*;
    wit_bindgen::generate!({ path: "wit", world: "formula" });
    export!(Formula);
}

#[cfg(target_family = "wasm")]
pub struct Formula;

#[cfg(target_family = "wasm")]
impl bindings::Guest for Formula {
    fn eval(formula: String, cells: Vec<(String, bindings::Cell)>) -> bindings::EvalOutcome {
        let map: Cells = cells.into_iter().map(|(k, c)| (k, from_cell(c))).collect();
        match evaluate(&formula, &map) {
            Ok(v) => bindings::EvalOutcome {
                ok: true,
                code: String::new(),
                detail: String::new(),
                value: Some(to_cell(v)),
            },
            Err(e) => bindings::EvalOutcome {
                ok: false,
                code: e.code().to_string(),
                detail: e.detail(),
                value: None,
            },
        }
    }
}

#[cfg(target_family = "wasm")]
fn from_cell(c: bindings::Cell) -> Value {
    match c {
        bindings::Cell::Empty => Value::Empty,
        bindings::Cell::Boolean(b) => Value::Bool(b),
        bindings::Cell::Number(n) => Value::Number(n),
        bindings::Cell::Text(s) => Value::String(s),
    }
}

#[cfg(target_family = "wasm")]
fn to_cell(v: Value) -> bindings::Cell {
    match v {
        Value::Empty => bindings::Cell::Empty,
        Value::Bool(b) => bindings::Cell::Boolean(b),
        Value::Number(n) => bindings::Cell::Number(n),
        Value::String(s) => bindings::Cell::Text(s),
    }
}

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
        // & reads a blank as the empty string (never Empty, never contagious).
        assert_eq!(
            ok("\"s\" & {{blank}}", &cells(&[("blank", Value::Empty)])),
            s("s")
        );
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
        assert_eq!(EvalError::TooDeep { limit: MAX_DEPTH }.code(), "too-deep");
        assert!(
            EvalError::UnknownColumn { key: "k".into() }
                .detail()
                .starts_with("{{k}}")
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

    // ── pins from the adversarial review ──
    #[test]
    fn percent_suffix_yields_to_every_operand_shape() {
        // A `%` followed by anything that can START an operand is a modulo,
        // never a percent suffix — function calls, unary minus, booleans
        // included (an earlier version read `7 % -3` as `(7%) - 3`).
        let c = cells(&[]);
        assert_eq!(ok("7 % -3", &c), n(1.0));
        assert_eq!(ok("50 % ABS(2)", &c), n(0.0));
        assert_eq!(ok("10 % SUM(3, 2)", &c), n(0.0));
        // ...while a `%` at the end, before a `)`, or before an operator stays
        // the percent suffix.
        assert_eq!(ok("50%", &c), n(0.5));
        assert_eq!(ok("(7)%", &c), n(0.07));
        // `50% + 1` is the ambiguous shape (see formula.pest); parens disambiguate.
        assert_eq!(ok("(50%) + 1", &c), n(1.5));
    }

    #[test]
    fn nan_compares_unequal_to_everything_including_itself() {
        let c = cells(&[]);
        assert_eq!(ok("(-1) ^ 0.5 == 1", &c), Value::Bool(false));
        assert_eq!(ok("(-1) ^ 0.5 != 1", &c), Value::Bool(true));
        assert_eq!(ok("(-1) ^ 0.5 == (-1) ^ 0.5", &c), Value::Bool(false));
        assert_eq!(ok("(-1) ^ 0.5 < 1", &c), Value::Bool(false));
    }

    #[test]
    fn boolean_chains_evaluate_each_operand_once() {
        // 20 nested ANDs must finish instantly; the exponential version took
        // ~4x longer per 2 levels (18s at 24 levels).
        let c = cells(&[]);
        let mut f = String::from("true");
        for _ in 0..20 {
            f = format!("({f} AND true)");
        }
        let started = std::time::Instant::now();
        assert_eq!(ok(&f, &c), Value::Bool(true));
        assert!(
            started.elapsed().as_millis() < 500,
            "chain evaluation is not linear"
        );
    }

    #[test]
    fn deep_nesting_reports_too_deep_instead_of_overflowing() {
        let c = cells(&[]);
        let f = format!(
            "{}1{}",
            "(".repeat(MAX_DEPTH + 10),
            ")".repeat(MAX_DEPTH + 10)
        );
        // Both guards are acceptable: the parser refuses first with its own
        // stack limit, or the evaluator with too-deep. What must NEVER happen
        // is a stack overflow abort.
        let e = err(&f, &c);
        assert!(
            matches!(e, EvalError::TooDeep { .. } | EvalError::Parse { .. }),
            "{e:?}"
        );
        // ...while a deeply nested but within-limit formula still evaluates.
        // One paren costs ~10 rule depths (paren -> or -> and -> ... ->
        // primary), so 20 parens is ~200 of the 256 the limit allows.
        let ok_f = format!("{}1{}", "(".repeat(20), ")".repeat(20));
        assert_eq!(ok(&ok_f, &c), n(1.0));
    }

    #[test]
    fn short_circuit_does_not_evaluate_the_tail() {
        // Lazy: the skipped operand is never run, so its errors never surface.
        let c = cells(&[]);
        assert_eq!(ok("false AND (1 + \"x\")", &c), Value::Bool(false));
        assert_eq!(ok("false AND (1 / 0)", &c), Value::Bool(false));
        assert_eq!(ok("false AND {{missing}}", &c), Value::Bool(false));
        assert_eq!(ok("true OR (1 / 0)", &c), Value::Bool(true));
        // The operand that IS reached is still validated.
        assert!(matches!(
            err("(1 + \"x\") AND false", &c),
            EvalError::Type { .. }
        ));
    }

    #[test]
    fn if_is_lazy() {
        let c = cells(&[]);
        // The guard formula every table author writes.
        assert_eq!(ok("IF(false, 1 / 0, 2)", &c), n(2.0));
        assert_eq!(ok("IF(true, 1, 1 / 0)", &c), n(1.0));
    }

    #[test]
    fn type_errors_name_the_operator_requirement() {
        let c = cells(&[]);
        // Never `expected string, got string` for a `-` on two strings.
        assert_eq!(
            err("\"a\" - \"b\"", &c).detail(),
            "expected number, got string"
        );
        assert_eq!(err("!1", &c).detail(), "expected boolean, got number");
        assert_eq!(err("ABS(\"x\")", &c).detail(), "ABS cannot take a string");
        assert_eq!(err("1 / 0", &c).detail(), "division by zero");
    }

    #[test]
    fn sum_of_all_blanks_is_zero_not_negative_zero() {
        let c = cells(&[("e", Value::Empty)]);
        let v = ok("SUM({{e}})", &c);
        assert_eq!(v, n(0.0));
        assert_eq!(v.to_string(), "0");
    }

    #[test]
    fn round_rejects_an_absurd_digit_count() {
        let c = cells(&[]);
        assert!(matches!(
            err("ROUND(1.5, 1e20)", &c),
            EvalError::BadArgument { .. }
        ));
        assert!(matches!(
            err("ROUND(1.5, -1e20)", &c),
            EvalError::BadArgument { .. }
        ));
    }

    #[test]
    fn percent_before_a_keyword_stays_a_percent() {
        // Regression pin (review round 2): excluding every letter from the
        // percent suffix turned `{{score}} >= 60% AND {{flag}}` into a parse
        // error. AND / OR are keywords, not operand starts — and that
        // includes the parenthesised operand form (round 3: `AND (x)` was
        // read as a CALL to the AND() function, i.e. `50 % AND(x)`).
        let c = cells(&[("b", n(2.0)), ("flag", Value::Bool(true))]);
        assert_eq!(ok("{{b}} > 50% AND {{flag}}", &c), Value::Bool(true));
        assert_eq!(ok("{{b}} > 50% AND ({{flag}})", &c), Value::Bool(true));
        assert_eq!(ok("{{b}} > 50% AND ({{b}} < 3)", &c), Value::Bool(true));
        assert_eq!(ok("{{b}} >= 60% OR false", &c), Value::Bool(true));
        assert_eq!(ok("IF({{b}} > 50% AND (true), 1, 2)", &c), n(1.0));
        assert_eq!(ok("{{b}} > 50% OR (false)", &c), Value::Bool(true));
        // A bare `50% AND (true)` is a type error — `50%` is a number — and
        // that is the correct reading; the pin is that it PARSES as AND.
        assert!(matches!(err("50% AND (true)", &c), EvalError::Type { .. }));
        // A real function call after `%` is still the binary modulo.
        assert_eq!(ok("50 % ABS(2)", &c), n(0.0));
        // A boolean literal after `%` is an operand start, so `50 % true` is a
        // modulo with a boolean operand — a type error, not a percent.
        assert!(matches!(err("50 % true", &c), EvalError::Type { .. }));
    }

    #[test]
    fn type_errors_name_the_offending_operand_either_side() {
        // Review round 2: the left operand must be named when IT is the one
        // out of family (`"a" - 1`), not `expected number, got number`.
        let c = cells(&[]);
        assert_eq!(err("\"a\" - 1", &c).detail(), "expected number, got string");
        assert_eq!(err("1 - \"a\"", &c).detail(), "expected number, got string");
        // `+` has two same-type branches; the operand that does not match
        // the OTHER side's family is the one named.
        assert_eq!(
            err("\"a\" + 1", &c).detail(),
            "expected number or string, got number"
        );
        assert_eq!(
            err("true + 1", &c).detail(),
            "expected number or string, got boolean"
        );
        assert_eq!(
            err("1 + true", &c).detail(),
            "expected number or string, got boolean"
        );
    }

    #[test]
    fn parse_errors_name_distinct_expectations() {
        let c = cells(&[]);
        // `1 +` wants an OPERAND; the old detail said `operator`.
        let d = err("1 +", &c).detail();
        assert!(d.contains("an operand"), "{d}");
        assert!(!d.contains("expected one of operator"), "{d}");
        // No repeated name on a multi-token failure.
        let d = err("007", &c).detail();
        let names: Vec<&str> = d.split(", ").collect();
        let mut sorted = names.clone();
        sorted.sort_unstable();
        sorted.dedup();
        assert_eq!(sorted.len(), names.len(), "{d}");
        assert!(!d.contains("operator"), "{d}");
    }
}
