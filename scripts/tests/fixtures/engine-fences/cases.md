# Parity cases

Text before.

```rust
// case-01 top-level
fn a() {}
```

```rust
// case-03 trailing blanks
fn b() {}


   
	
```

```rust
// case-04 leading blanks


fn c() {}
```

```rust
// case-05 indented body kept
    fn d() {
        x();
    }
```

- item one

  ```rust
  // case-06 list tight
  fn e() {}
  ```
- item two

- item

  ```rust
    // case-07 extra indent kept
      fn f() {}
    ```

  after the fence
1. ordered

   ```rust
   // case-08 ordered list
   fn g() {}
   ```
- first

- second

  ```rust
  // case-09 loose list
  fn h() {}
  ```

- third
- outer
  - inner

    ```rust
    // case-10 nested list
    fn i() {}
    ```
- lazy intro line
  wrapped continuation

  ```rust
  // case-11 lazy continuation
  fn j() {}
  ```
> quoted text
>
> ```rust
> // case-12 blockquote
> fn k() {}
> ```
> > doubly quoted
> >
> > ```rust
> > // case-13 nested quote
> > fn l() {}
> > ```
> quote opener
lazy quote line
>
> ```rust
> // case-14 quote lazy
> fn m() {}
> ```
~~~rust
// case-15 tilde fence
fn n() {}
~~~~~~

````rust
// case-16 four backticks
```
still inside
````

```rust
// case-17 trailing text on closer
fn o() {}
``` trailing

<div align="center">

```rust
// case-18 div container
fn p() {}
```

</div>

Paragraph line
```rust
// case-19 after paragraph
fn q() {}
```
- ```rust
  // case-20 fence on marker line
  fn r() {}
  ```
- item

	```rust
	// case-21 tab indented list
	fn s() {}
	```
10. ten

    ```rust
    // case-22 two digit ordered
    fn t() {}
    ```
```rust
// case-23 unicode 中文 高峰 "quoted" <tag> & amp
const s: &str = "a<b&c";
```

- item

  ```rust
  // case-24 closing under-indented
  fn u() {}
```

after list
    ```rust
    // case-25 fence indented four at top level
        fn v() {}
    ```

> ```rust
> // case-26 unterminated in quote
> fn w() {}

after quote
```rust
// case-27 unterminated to EOF
fn x() {}
not closed