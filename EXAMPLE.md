# Example

All the examples are scripts for the `scripts` section of your `package.json`. Each run reads all the **.feature** files of the analysis folder and its subfolders, skipping the `node_modules`, `dist` and `.git` folders, and writes an HTML report.

The output folder is deleted and created again on every run, so use a folder that contains only the report.

## Default execution

```json
"gherkin-detailer": "gherkin-detailer"
```

Reads the current folder and writes the report, with the _white_ theme, to the default folder *report/gherkin-detailer/*.

## Custom analysis folder execution

```json
"gherkin-detailer": "gherkin-detailer -a 'documentation/features/'"
```

Reads the folder *documentation/features/* and writes the report to the default folder *report/gherkin-detailer/*.

## Custom output folder execution

```json
"gherkin-detailer": "gherkin-detailer -o 'output/'"
```

Reads the current folder and writes the report to the folder *output/*.

## Custom theme execution

```json
"gherkin-detailer": "gherkin-detailer -t 'black'"
```

Reads the current folder and writes the report, with the _black_ theme, to the default folder *report/gherkin-detailer/*.

## All options together

```json
"gherkin-detailer": "gherkin-detailer -a 'documentation/features/' -o 'output/' -t 'black'"
```

Reads the folder *documentation/features/* and writes the report, with the _black_ theme, to the folder *output/*.

## Reading the report

Given these two files:

```gherkin
# features/login.feature
Feature: Login

  Scenario: Successful login
    Given the user is on the login page
    When the user submits valid credentials
    Then the dashboard is shown
```

```gherkin
# features/profile.feature
Feature: Profile

  Scenario: Open the profile
    Given a user is on the login page
    When the user submits valid credentials
    Then the profile page is shown
```

the report shows:

* `When the user submits valid credentials` in **red**, on both files: it is written the same way twice, so it should use the same step definition.
* `Given the user is on the login page` and `Given a user is on the login page` in **orange**: they are worded differently, but they describe the same state. Writing them the same way lets them share one step definition.
* `Then the dashboard is shown` and `Then the profile page is shown` without a color, as different outcomes.
