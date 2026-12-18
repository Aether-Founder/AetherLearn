Toetsweek 2 — local learning files
===================================

Drop files (PDFs, slides, etc.) here to make them available on the
/toetsweek2 pages.

Folder convention:

  Subject-level files (shown on the subject page):
    public/toetsweek2-files/{subject-id}/{file}

  Paragraph-level files (shown on the paragraph page):
    public/toetsweek2-files/{subject-id}/{chapter-id}/{paragraph-id}/{file}

Example:

  public/toetsweek2-files/natuurkunde/beweging/1.1-plaats-en-snelheid/samenvatting.pdf

- {subject-id}    must match a subject id from content/subjects/index.json
                  (e.g. natuurkunde, scheikunde, wiskunde-a)
- {chapter-id}    must match a chapter folder under
                  content/toetsweek2/{subject-id}/chapters/
- {paragraph-id}  must match a paragraph JSON id inside that chapter

Files appear automatically — no config needed. Paragraph pages show a
Preview and Download button for each file.
