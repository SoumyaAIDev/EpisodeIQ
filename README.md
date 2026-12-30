
# 🎙️ Podcast Research Agent

Turn long podcasts into searchable knowledge.

Podcast Research Agent is an AI-powered application that transforms long podcasts into searchable, structured knowledge. Users can add YouTube podcasts or upload audio files, generate timestamped transcripts, explore AI-generated summaries, chat with podcast episodes, and research information across multiple podcasts.

The application also includes a LangGraph-powered AI research agent that can perform multi-step tasks and request human approval before sending emails. An evaluation dashboard measures retrieval quality and answer accuracy.

## 🚀 Features

- **YouTube Podcast Ingestion:** Add podcasts using YouTube URLs. The app retrieves the audio track and transcribes it with Whisper.
- **Audio Upload:** Upload audio files and generate transcripts using OpenAI Whisper.
- **AI-Powered Summarization:** Generate structured summaries, guest information, key takeaways, tools, books, action items, and chapters.
- **Chat with Podcasts:** Ask questions about individual podcast episodes using Retrieval-Augmented Generation (RAG).
- **Voice Questions:** Use the microphone button beside the chat input to dictate a podcast question (browser microphone permission is required).
- **Installable Mobile Web App:** Install the site from a supported mobile browser to add it to your home screen. Open the site over HTTPS, then use the in-app **Install app** option or your browser's Add to Home Screen menu. This is a Progressive Web App, not a native Android APK.
- **Follow-up Questions:** Follow-ups are rewritten into standalone questions using the chat history before searching.
- **Reranked Search:** A small LLM reorders the hybrid search candidates so the most useful passages reach the answer. Turn it on or off per evaluation run to compare results.
- **Timestamped Sources:** View clickable timestamps that take you directly to the relevant YouTube moment.
- **Research Across Podcasts:** Search and retrieve information across multiple podcast episodes using hybrid search.
- **AI Research Agent:** Execute multi-step research tasks using LangGraph and AI tools.
- **Human-in-the-Loop Approval:** Review and approve email drafts before the agent sends them.
- **Evaluation Dashboard:** Measure retrieval and answer quality using Precision@k, Recall@k, Hit Rate, MRR, Faithfulness, Answer Relevance, and Abstention Accuracy.

## 🛠️ Tech Stack

### Backend
- Python
- FastAPI
- SQLAlchemy
- Alembic
- Celery
- Redis

### AI / LLM
- OpenAI API
- LangChain
- LangGraph
- Retrieval-Augmented Generation (RAG)
- Whisper
- Text Embeddings

### Database
- PostgreSQL
- pgvector
- PostgreSQL Full-Text Search

### Frontend
- React
- Vite
- Tailwind CSS
- Axios
- React Router

### DevOps and Tools
- Docker
- Docker Compose
- Mailpit
- Pytest
- FFmpeg

## 🏗️ Architecture

The application uses a React frontend connected to a FastAPI backend.

FastAPI handles API requests, while long-running operations such as transcription, chunking, embedding generation, summarization, agent execution, and evaluations are processed asynchronously using Celery and Redis.

PostgreSQL stores podcast information, transcripts, embeddings, agent state, and evaluation results.

LangGraph manages the AI agent workflow, including tool execution and human approval before email delivery.

## 📂 Project Structure

```text
Podcast-Research-Agent/
│
├── backend/
│   └── app/
│       ├── api/
│       │   └── routes/
│       ├── services/
│       ├── ingestion/
│       ├── rag/
│       ├── summarization/
│       ├── agents/
│       ├── evaluation/
│       ├── tasks/
│       ├── models/
│       └── schemas/
│
├── frontend/
│   └── src/
│       ├── components/
│       ├── hooks/
│       ├── layouts/
│       ├── pages/
│       ├── services/
│       └── utils/
│
├── docker-compose.yml
├── .env.example
└── README.md
```

## ⚙️ Installation and Setup

### Prerequisites

Make sure you have installed:

- Python
- Node.js and npm
- Docker Desktop
- OpenAI API Key
- FFmpeg (used to prepare audio for Whisper)

### 1. Clone the Repository

```bash
git clone <your-repository-url>
cd Podcast-Research-Agent
```

### 2. Configure Environment Variables

Copy the example environment file:

```bash
cp .env.example .env
```

For Windows PowerShell:

```powershell
copy .env.example .env
```

Add your OpenAI API key to the `.env` file:

```env
OPENAI_API_KEY=your_openai_api_key
```

### 3. Run the Application Using Docker

```bash
docker compose up --build
```

Once the containers are running, access the application:

| Service | URL |
|---|---|
| Frontend Application | http://localhost:3000 |
| FastAPI Documentation | http://localhost:8000/docs |
| Mailpit Email Inbox | http://localhost:8025 |

Database migrations run automatically when the API container starts.

## 💻 Local Development

For local development, run the database, Redis, and Mailpit through Docker.

```bash
docker compose up -d db redis mailpit
```

### Backend Setup

```bash
cd backend

python -m venv .venv
```

Activate the virtual environment:

Windows:

```powershell
.venv\Scripts\Activate.ps1
```

Linux / macOS:

```bash
source .venv/bin/activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Copy environment variables:

```bash
cp ../.env .env
```

Run database migrations:

```bash
alembic upgrade head
```

Start the FastAPI server:

```bash
uvicorn app.main:app --reload
```

### Start the Celery Worker

Open another terminal in the backend directory:

```bash
celery -A app.tasks.celery_app worker --loglevel=INFO
```

For Windows:

```bash
celery -A app.tasks.celery_app worker --loglevel=INFO --pool=solo
```

### Frontend Setup

Open another terminal:

```bash
cd frontend

npm install

npm run dev
```

The frontend development server will run at:

http://localhost:5173

## 📖 How to Use

1. **Add a Podcast:** Paste a YouTube URL.
2. **Process the Podcast:** The application retrieves audio, transcribes it, generates embeddings, and creates a structured summary.
3. **Explore Podcast Details:** View summaries, chapters, key takeaways, and searchable transcripts.
4. **Chat with a Podcast:** Ask questions and receive answers supported by timestamped transcript sources.
5. **Research Across Podcasts:** Search for information across multiple processed podcast episodes.
6. **Run the AI Agent:** Give the agent a research task and let it use available tools.
7. **Approve Email:** Review the generated email draft and approve or reject it before sending.
8. **Evaluate Results:** Run evaluations to measure retrieval performance and answer quality.

## 📊 Evaluation Metrics

The evaluation dashboard measures:

| Metric | Description |
|---|---|
| Precision@k | Measures relevant chunks among the top-k retrieved results. |
| Recall@k | Measures how many relevant chunks were retrieved. |
| Hit Rate | Measures questions with at least one relevant result. |
| MRR | Measures the ranking position of the first relevant result. |
| Faithfulness | Measures whether answer claims are supported by retrieved sources. |
| Answer Relevance | Measures how relevant the generated answer is to the expected answer. |
| Abstention Accuracy | Measures whether the system correctly says it does not know when information is unavailable. |

## 🧪 Running Tests

Run unit tests:

```bash
cd backend
pytest tests/unit
```

For integration tests, start the Docker database and create the test database:

```bash
docker compose exec db createdb -U podcast podcast_agent_test
```

Run integration tests:

```bash
TEST_DATABASE_URL=postgresql://podcast:podcast@localhost:5432/podcast_agent_test pytest -v
```

## 🔌 API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Check database and Redis status |
| POST | `/api/podcasts/ingest` | Add a YouTube podcast |
| POST | `/api/podcasts/upload-audio` | Upload audio |
| GET | `/api/podcasts` | Retrieve podcasts |
| GET | `/api/podcasts/{id}` | Get podcast details |
| GET | `/api/podcasts/{id}/status` | Check processing status |
| GET | `/api/podcasts/{id}/transcript` | Retrieve transcript |
| GET | `/api/podcasts/{id}/summary` | Retrieve summary |
| DELETE | `/api/podcasts/{id}` | Delete a podcast |
| POST | `/api/chat` | Chat with a podcast |
| POST | `/api/research/search` | Research across podcasts |
| POST | `/api/agent/run` | Start an AI agent task |
| GET | `/api/agent/runs` | Retrieve recent agent runs |
| GET | `/api/agent/{run_id}/status` | Check agent execution status |
| POST | `/api/agent/{run_id}/confirm` | Approve or reject email |
| POST | `/api/evaluation/run` | Start an evaluation |
| GET | `/api/evaluation/results` | Retrieve evaluation results |

## 🔐 Responsible Use

- Use the YouTube ingestion feature only for content you have permission to process. The application retrieves the audio track for transcription.
- Transcripts belong to their respective creators.
- Keep full transcripts private and share summaries or short quotations responsibly.
- Email delivery requires human approval.

## 👩‍💻 Author

**D. Soumya**

AI Engineer | Generative AI | Python | RAG | LangChain | LangGraph

---

⭐ If you find this project interesting, feel free to explore the repository!
