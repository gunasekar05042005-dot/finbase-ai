# Serving the web app and API

The Dockerfile builds the React client, installs Python dependencies, and starts a single FastAPI worker. The server serves the client and API from the same origin. This is a deployment recipe. Verify the image in the target environment before sharing a link.

## Local Docker test on Windows

Start with the six sample PDFs in backend/data and a valid backend/.env. Stop any local server on port 8000 first.

```powershell
docker build -t finbase-demo .
$data = (Resolve-Path .\backend\data).Path
docker run --rm -p 127.0.0.1:8000:8000 --env-file .\backend\.env --mount "type=bind,source=$data,target=/app/backend/data,readonly" finbase-demo
```

The image excludes PDFs, secrets and the local Chroma database. Startup indexes the six mounted documents using a writable container filesystem. The model download and embedding step take time. The image requires access to package repositories during build and the model and Gemini services at runtime.

## Public demo checklist

1. Use a container host with long-running CPU processes, writable local storage and a way to mount the six PDFs privately at `/app/backend/data`. Confirm you may use the supplied documents in a public demo. The chatbot can reveal excerpts.
2. Set `GEMINI_API_KEY` as a runtime secret. Set `GEMINI_MODEL` to the tested model if needed. Keep secrets out of the repository and frontend. The container listens on the injected `PORT` or 8000 by default.
3. Allow time for startup indexing and use `/health` for readiness. Use one instance for this demonstration. Protect the public API with request limits and set a provider quota. The sample app has no built-in authentication or traffic controls.
4. Open the public HTTPS address in a private browser window. Check the homepage, a real cited answer, a refusal, and `/docs`. The health check alone does not test generation. Add the verified URLs to the repository description or README.
5. Share the base URL and its `/docs` page. The actual chat endpoint expects POST at `/api/chat`. A GET request in the address bar will not submit a question.
