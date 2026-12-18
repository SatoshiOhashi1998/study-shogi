# Study Shogi

将棋の勉強用画像ライブラリ。React + TypeScript + Vite で構成し、PersonalHub (Flask) をAPIサーバーとして利用します。

## Development

```bash
npm install
npm run dev
```

Vite development server: http://localhost:5173/react/StudyShogi/

The development server proxies `/api` requests to PersonalHub at http://127.0.0.1:5000.

## Production

```bash
npm run build
```

Copy the contents of `dist/` to `PersonalHub/app/static/react/StudyShogi/`.

Production URL: http://localhost:5000/react/StudyShogi/

## Image library

Set `SHOGI_IMAGE_DIR` in PersonalHub's `.env`. Images are referenced in their original location and are not moved or copied. SHA-256 is used to recognize the same image across rescans and file renames. Metadata and tags are stored in a dedicated SQLite database, separate from PersonalHub's main database.
