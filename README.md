# n-zad.github.io

My personal website, with my projects, a timeline and my resume. It's live at **[n-zad.github.io](https://n-zad.github.io)**.

It's plain HTML, CSS and JavaScript, with no framework and no build step. The home page banner is an interactive contour map: click to drop a point and it rolls downhill, which is roughly how a neural network learns.

## Files

| Path | What it is |
| --- | --- |
| `index.html` | Home page: recent work, timeline and about |
| `projects.html` | Full project list, with filters |
| `projects/` | Longer write-ups of four projects |
| `assets/style.css` | All styles, with the dark and light colors at the top |
| `assets/site.js` | Light switch, back-to-top button and project filters |
| `assets/map.js` | The contour map |
| `assets/Nickzad_Bayati_Resume.pdf` | My resume |

## Running it locally

```sh
python3 -m http.server
```

Then open <http://localhost:8000>.

## Making changes

- **Add a project:** copy an `<li>` in `projects.html` and give it its own `id`.
- **Add it to the timeline:** add an `<li>` under the right year in `index.html` and link it to `projects.html#its-id`. Use `class="school"` for coursework. The timeline section of `assets/style.css` explains the other options.
- **Publish:** push to `main`, and GitHub Pages updates the site.

## Credits

The font is [Schibsted Grotesk](https://github.com/schibsted/schibsted-grotesk), used under the SIL Open Font License.
