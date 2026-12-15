# gherkin-detailer

`gherkin-detailer` finds gherkins that are written twice, or almost twice, in your project. It reads every `.feature` file, compares all features, scenarios and steps with each other, and writes an HTML report that marks the identical ones in red and the similar ones in orange.

Use it to spot steps that mean the same thing but are worded differently, such as `Given the user is logged in` and `Given a user is logged in`, and to keep one wording, and so one step definition, for each of them.

## Documentation

* [Summary](SUMMARY.md)
* [Examples](EXAMPLE.md)
* [Glossary](GLOSSARY.md)
* [Changelog](CHANGELOG.md)

## Requirements

* Node.js 22.12 or newer

## Installation

As a global tool:

```bash
$ npm install -g gherkin-detailer

$ yarn global add gherkin-detailer
```

Or as a devDependency:

```bash
$ npm install -D gherkin-detailer

$ yarn add --dev gherkin-detailer
```

## Usage

Run it from the root of your project:

```bash
$ gherkin-detailer
```

If you installed it as a devDependency, add a script to your `package.json`:

```json
"scripts": {
  "gherkin-detailer": "gherkin-detailer -a ./features/ -t black"
}
```

and run it with `npm run gherkin-detailer` or `yarn gherkin-detailer`.

Then open `report/gherkin-detailer/index.html` in a browser.

### Options

| Option | Description | Default |
|---|---|---|
| `-a, --analysis <analysis>` | Folder to analyse, with all its subfolders | the current folder |
| `-o, --output <output>` | Folder to write the report to | `./report/gherkin-detailer/` |
| `-t, --theme <theme>` | Report theme: `white` or `black` | `white` |
| `-v, --version` | Show the version number | |
| `-h, --help` | Show the help | |

> **Warning:** the output folder is deleted and created again on every run. Do not point `--output` to a folder that contains anything else than the report.
>
> The output folder must be inside the current folder: if it already exists outside of it, the run stops with the error `Cannot delete files/directories outside the current working directory`.

### Help

```text
$ gherkin-detailer --help

Usage: gherkin-detailer [options]

Options:
  -v, --version              output the version number
  -a, --analysis <analysis>  Select folder to analyse
  -o, --output <output>      Select folder to output
  -t, --theme <theme>        Select report theme (choices: "white", "black",
                             default: "white")
  -h, --help                 display help for command
```

## The report

The report has six pages, linked from the menu at the top of each page:

| Page | Content |
|---|---|
| **Files** | Every file with its features, scenarios, steps and examples tables, in order |
| **Features** | All `Feature:` lines |
| **Scenarios** | All `Scenario:`, `Example:` and `Scenario Outline:` lines |
| **States** | All `Given` steps, with the `And` and `But` steps that follow them |
| **Actions** | All `When` steps, with the `And` and `But` steps that follow them |
| **Outcomes** | All `Then` steps, with the `And` and `But` steps that follow them |

Every row has an ID such as `st-2-0`: the type (`fe` feature, `sc` scenario, `st` state, `ac` action, `ou` outcome), the number of the file in the report, starting from 0, and the position of the row among the rows of the same type in that file. Files are sorted by path, so IDs stay the same between runs as long as the files do not change.

The **Similarities** column links to every other row that matches the row.

### Colors

* **Red** (equal): the row has an identical copy elsewhere, ignoring upper and lower case and characters such as `.` or `!`. Identical steps should share one step definition, so check that they really describe the same thing.
* **Orange** (similar): the row is close to other rows, but not identical. These are the rows to review: either they describe the same thing and should be worded the same way, or they are different and the wording could make the difference clearer.

![Files page](./example1.png "Files page")

![Actions page](./example2.png "Actions page")

## How it works

1. **Reading:** all files ending in `.feature` in the analysis folder and its subfolders are read.
   * Folders named `node_modules`, `dist` or `.git` are skipped, at any depth.
   * Files and folders that cannot be read, such as broken symlinks, are skipped.
   * Symlinks are followed, and each folder is read once.
2. **Parsing:** lines are recognised by their first word, in any case: `Feature`, `Scenario`, `Example:`, `Scenario Outline`, `Given`, `When`, `Then`, `And`, `But`, and the `Examples` tables. Other lines, such as descriptions, tags and comments, are ignored.
3. **Comparing:** every feature, scenario and step line, including its keyword, is compared with every other one, in all files and of all types. The comparison uses [fuzzyset.js](https://github.com/Glench/fuzzyset.js), which scores from 0 to 1 how many short groups of letters two lines share, ignoring upper and lower case and characters such as `.` or `!`.
   * A score of 1 means the lines are equal (red).
   * A score of 0.75 or more means the lines are similar (orange).

### Limitations

* The comparison is based on spelling, not meaning: `the user is logged in` and `the customer is signed in` are not matched, while `deletes an order` and `creates an order` are.
* Steps that differ only by a value, such as `the total is 10 euros` and `the total is 20 euros`, are reported as similar.
* Reused steps are expected in gherkins, so many rows can be red in a large project.
* The threshold of 0.75 cannot be changed.
* Only English keywords are supported, and some keywords are not recognised:
  * `Scenario Template:` is listed as a scenario named `Template: …`.
  * `Scenarios:`, another name for `Examples:`, is listed as a scenario named `s:`, and its table is left out.
  * Steps written with `*` are left out.
* The exit code does not depend on the gherkins found, so the tool cannot fail a CI build when it finds similar gherkins.
* Every line is compared with every other line, so the analysis slows down quickly on projects with thousands of steps.

## Development

```bash
$ yarn install
$ yarn lint      # ESLint
$ yarn test      # Mocha unit tests
$ yarn build     # compiles src/ to dist/
$ node dist/index.js -a fixtures/features   # report of the test fixtures in ./report/gherkin-detailer/
```

The `.feature` files used by the tests are in `fixtures/features/`.
