# One Slot Left

[Open the live planner](https://shubham-padkonde.github.io/one-slot-left/)

An internship list may contain dozens of real projects while allowing only one active application. One Slot Left turns pasted spreadsheet rows into a count of applications, with a reason for each limit.

## Try it

Run the following from this folder with Python 3. Visit http://localhost:8080 in a browser. The app uses native JavaScript modules, so serve it over HTTP.

```sh
python3 -m http.server 8080 --bind 127.0.0.1 --directory docs
```

Open the sample. Its 38 rows describe 37 projects. Assuming both example cycles are open and the student qualifies, 35 KAUST projects allow one active application. Two distinct IIT Gandhinagar projects allow two separate submissions. One repeated project adds zero. Expand KAUST and mark one project applied. The remaining count changes from three to two. Undo restores the original count.

This is a simulation. The example mixes historical project titles, invented examples and illustrative identifiers. It does not advertise live openings.

The coloured lines show how distinct projects share the available slots. Hover or focus a programme to isolate its lines. Grey lines stop when no slot is available. On large lists the diagram samples the lines, while the numbers continue to show the full totals. Press `/` to search.

## Import your shortlist

Choose **Import list** to paste cells from Excel or Google Sheets, or upload a UTF-8 CSV. The app appends rows to **My list**. The limit is 1,000 rows. For a native workbook, copy the cells or export one sheet as CSV.

```csv
Programme,Project,ID,URL
KAUST VSRP,Example A,KA-1,
KAUST VSRP,Example B,KA-2,
Example Graduate Programme 2027,Example C,E-1,
```

- Include a programme and title. Use the same official project ID throughout, or provide a project-specific HTTP or HTTPS link.
- Give each recruitment cycle a separate name. Use a unique ID when several roles share a form. Missing identifiers need review.
- Open an unknown programme and choose **Set rule**. Check its official terms. You can store the source URL alongside a personal rule. The tool never infers a submission limit from how many offers someone may accept.
- Record every relevant application, including jobs applied to outside this shortlist. Application records do not send any data to an employer.
- Open the three-dot menu to export a CSV snapshot. Importing the snapshot restores the rows only. Personal rules and application history must be set again.

## Counting method

1. Resolve a known programme by exact alias. Keep unknown programmes separate and uncounted until the student confirms their rules.
2. Group project IDs within each programme. Clean marketing tags from URLs. Index IDs for each link before deduplication, so row order is immaterial. A link with one known ID can join its matching project. A link-only row sharing a URL with two known IDs needs review.
3. Check history. For each open programme, count unsubmitted projects with identifiable records. Cap this number by its remaining allowance. Closed programmes add zero.
4. Sum the programme counts. Search and view filters only change what is displayed.

The result estimates capacity under the saved rules. It does not check academic eligibility, confirm whether an individual role is live or read employer accounts. A missing submission or an outdated rule can affect the result. Confirm on the official portal before acting.

## Where the rules came from

Policies checked on 23 December 2026.

- [KAUST VSRP](https://admissions.kaust.edu.sa/study/internships) allows a single active application. Remove the record when a slot becomes available again.
- [IIT Gandhinagar SRIP 2026](https://srip.iitgn.ac.in/info/faq-2026/) required a separate submission for each project. This cycle is [archived](https://srip.iitgn.ac.in/info/).
- [IIIT-Delhi Summer 2026](https://iiitd.ac.in/placement/summer-internships) allowed up to three project choices. This cycle is archived.
- [Google Careers](https://support.google.com/googlecareers/answer/6095391?hl=en) limits applications in a rolling 30 days and specifies a separate 90-day interval for the same role. Calculated dates are estimates from the times you entered.

## Hosting

GitHub Pages serves the static files in `docs/` from the main branch. All project data stays in the current browser.

## Development and checks

Run tests with Node.js 20 or later. No package installation or API keys are needed.

```sh
node --test tests/*.test.mjs
```

| File | What it does |
| --- | --- |
| `docs/engine.mjs` | CSV and TSV import, project matching, rules, dates and CSV export |
| `docs/planner.mjs` | Page state, forms, actions, keyboard controls and browser storage |
| `docs/ui.mjs` | Escaping, labels, links, icons and the application flow diagram |
| `docs/index.html` and `docs/style.css` | Page structure and responsive light and dark themes |
| `tests/ui.test.mjs` | Diagram counts, grouping, and scaled views |
| `tests/engine.test.mjs` | Rule, import, history and duplicate regression tests |

### A bug caught during development

Two entries for the same role counted twice if one included an ID and the other carried only a tracking link. Grouping by the first identifier present gave the rows different keys. Indexing links before matching fixed the underidentified row without collapsing different IDs on the same shared page. Regression tests cover input order, existing history and ambiguous links.

## Data and credits

The app operates in the browser and stores data in local storage for that origin. It has no analytics, upload service or external AI calls. Anyone using the same browser profile may see saved rows. Clear a list from its menu or remove site data to erase the local records. Use sample or public postings for demonstrations.

AI assistance was used for research, code, tests and documentation. The bundled DM Sans and Space Grotesk font subsets are distributed under the SIL Open Font License. Their notices are in `docs/fonts`.

