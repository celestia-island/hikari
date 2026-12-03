# More cases

- a
  - b
    - c

      ```rust
      // case-31 three level list
      fn a() {}
      ```
* star

  ```rust
  // case-32 star marker
  fn b() {}
  ```

+ plus

  ```rust
  // case-33 plus marker
  fn c() {}
  ```
- item

  second paragraph

  ```rust
  // case-34 second paragraph in item
  fn d() {}
  ```
> - quoted item
>   ```rust
>   // case-35 quote then list
>   fn e() {}
>   ```
- item

  > quote in item
  >
  > ```rust
  > // case-36 list then quote
  > fn f() {}
  > ```
- - -

```rust
// case-37 after thematic
fn g() {}
```

#604 not a heading

```rust
// case-38 after hash604
fn h() {}
```

Paragraph
---

```rust
// case-39 after dash break
fn i() {}
```

<!-- comment -->

```rust
// case-40 after html comment
fn j() {}
```

<div>

```rust
// case-41 unclosed div
fn k() {}
```

<p align="center"><img src="x.png"/></p>

```rust
// case-42 after self contained html
fn l() {}
```

<img src="a.png">
<img src="b.png">

```rust
// case-43 after html run
fn m() {}
```

| a | b |
|---|---|
| 1 | 2 |

```rust
// case-44 after table
fn n() {}
```

- item

  ```rust
  // case-45 lazy after fence
  fn o() {}
  ```
  lazy text after fence
- next
  - indented list start

    ```rust
    // case-46 indented list
    fn p() {}
    ```
- item with text
      deep indented continuation

      ```rust
      // case-47 deep indent
      fn q() {}
      ```
> > > deep quote
> > >
> > > ```rust
> > > // case-48 triple quote
> > > fn r() {}
> > > ```
1) paren ordered

   ```rust
   // case-49 paren marker is no list
   fn s() {}
   ```

10. ten item
20. twenty item

    ```rust
    // case-50 ordered second item
    fn t() {}
    ```
- a



  ```rust
  // case-51 many blank lines
  fn u() {}
  ```


- b
```rust
// case-52 spaces before fence info
   fn v() {}   
```   

- 	item tab after marker

  ```rust
  // case-53 tab after marker
  fn w() {}
  ```
-	Tab separated marker

  ```rust
  // case-54 tab separated marker is no list
  fn x() {}
  ```
<div align="center">
<div>

```rust
// case-55 nested divs
fn y() {}
```

</div>
</div>

- item

  ```rust
  // case-56 cr inside
  fn z() {}
  ```

- outer
  - inner

    ```rust
    // case-57 nested with lazy
    fn aa() {}
    ```
  inner lazy
outer lazy at base
- sibling
> quote
> - list in quote
>   - nested
>
>     ```rust
>     // case-58 quote list nested
>     fn ab() {}
>     ```
```rust
// case-59 ends with spaces   
   
```
