# AdaptiveAI Cloud Scheduler

> **“Adaptive AI-Driven Multi-Objective Task Scheduling for Dynamic Application Workloads in Cloud Data Centres to Reduce Execution Delay, Resource Imbalance, Energy and Cost”**

[![License](https://img.shields.io/badge/License-Apache_2.0-blue.svg)](LICENSE)
[![Status](https://img.shields.io/badge/Status-Research_Ready-emerald.svg)]()
[![Target](https://img.shields.io/badge/Target-CloudSim_Plus_v8.0-sky.svg)]()

---

## 1. Project Overview
Modern hyperscale cloud data centers (e.g., AWS EC2, Google Cloud Compute Engine, Microsoft Azure) process massive volumes of dynamic computational workloads. These workloads range from image and video stream transcoding to deep learning inference and distributed data analytics. Traditional heuristics such as **First-Come-First-Served (FCFS)**, **Round Robin (RR)**, and **Min-Min** suffer from critical shortcomings:
- **Resource Imbalance**: Concentration of heavy workloads on small subsets of virtual machines while others idle.
- **Excessive Power Consumption**: Disregard for static idle host power versus dynamic utilization power scaling.
- **High SLA Violation Rates**: Lack of proactive deadline awareness and laxity classification.
- **Unbounded Delays**: Starvation of low-priority or memory-intensive jobs.

**AdaptiveAI Cloud Scheduler** is a full-stack, research-grade scheduling platform that incorporates:
1. **Dynamic Objective Weighting** ($\exp(B \cdot s)$) driven by real-time cluster pressure signals.
2. **Machine Learning Runtime Predictor** (Gradient Boosting, XGBoost, Random Forest, Linear Regression).
3. **Hard Constraint Filtering & Strict Candidate Pruning** (Max 5 candidate VMs per decision).
4. **CloudSim Plus Discrete-Event Simulator Integration** for realistic MIPS execution, queue waiting time, and PowerModelDatacenter energy calculation.
5. **Real-Time Live Audit Feed** powered by Server-Sent Events (SSE).

---

## 2. Architectural Pipeline

```
External Application (Image / Video / Analytics / ML)
       │
       │ POST /api/v1/tasks (X-API-Key: sk_live_...)
       ▼
REST Ingestion Gateway & Validation
       │
       ▼
PostgreSQL / Persistent Database & Queue
       │
       ▼
AdaptiveAI Scheduler Evaluation Daemon (Every 2.5s)
       ├── 1. Priority + Deadline + Aging Queue Sort
       ├── 2. Computational Workload Profiler
       ├── 3. Candidate Hard Constraint Filter
       ├── 4. Prune to Maximum 5 Candidate VMs
       ├── 5. ML Runtime Prediction Engine
       ├── 6. Cluster Context & Urgency Analyzer
       ├── 7. Dynamic Objective Weighting (exp(B · s))
       ├── 8. Multi-Objective Normalized Scoring
       └── 9. Argmax Best VM Selected
       │
       ▼
Atomic VM Reservation (AVAILABLE → RESERVED → BUSY)
       │
       ▼
Execution Dispatcher
       ├── CloudSim Plus Simulation Target (Discrete-Event)
       └── Real VM Adapter Interface (AWS / GCP / K8s extension)
       │
       ▼
Task Completion & Metrics Emission
       │
       ├── Task: COMPLETED
       ├── VM: Released to AVAILABLE
       └── SSE Real-Time Event Broadcast to Dashboard
```

---

## 3. Mathematical Formulations & Algorithms

### 3.1 Persistent Queue Sorting (Priority + Deadline + Aging)
$$\text{QueuePriority}_i = \text{basePriority}_i + \alpha_{\text{aging}} \cdot W_i + \beta_{\text{urgency}} \cdot U_i$$
- $\alpha_{\text{aging}} = 0.05$: Prevents starvation over elapsed wait time $W_i$.
- $\beta_{\text{urgency}} = 2.0$: Elevates tasks approaching their SLA deadlines.

### 3.2 Cluster Context & Load Analysis
$$L = a_1 \cdot \overline{\text{CPU}} + a_2 \cdot \overline{\text{RAM}} + a_3 \cdot P_Q + a_4 \cdot F_O \quad (\sum a_i = 1)$$
Laxity factor $\lambda_i$:
$$\lambda_i = \frac{t_{\text{deadline}} - t_{\text{current}}}{T_{\text{best}}}$$
- $\lambda_i < 1.0 \implies \mathbf{IMPOSSIBLE}$
- $1.0 \le \lambda_i < 2.5 \implies \mathbf{AT\_RISK}$
- $\lambda_i \ge 2.5 \implies \mathbf{FEASIBLE}$

Normalized Urgency:
$$U_i = \operatorname{clip}\left(\frac{\lambda_{\max} - \lambda_i}{\lambda_{\max} - 1.0}, 0.0, 1.0\right) \quad (\lambda_{\max} = 5.0)$$

### 3.3 Dynamic Objective Weighting
$$w'_k = w_{0,k} \cdot \exp\left( \sum_{m=1}^6 B_{k,m} \cdot s_m \right)$$
Coupling Matrix $B$ maps 6 system stress signals (Load, Energy, Cost, Urgency, Queue, Overload) to the 6 objectives: Time, Utilization, Load Balance, Energy, Cost, and Deadline.

### 3.4 Multi-Objective Normalized Scoring
$$n_k(j) = \frac{x_{k,\max} - x_{k,j}}{x_{k,\max} - x_{k,\min}}, \quad \operatorname{Score}(j) = \sum_{k} w_k \cdot n_k(j)$$
$$\operatorname{BestVM} = \arg\max_{j \in \text{Candidates}} \operatorname{Score}(j)$$

---

## 4. Technology Stack
- **Frontend**: React 19, TypeScript, Tailwind CSS, Recharts, Lucide Icons, Vite.
- **Backend**: Node.js, Express, TypeScript (`server.ts`).
- **Database**: PostgreSQL (DDL & migrations in `database/migrations/`) with transactional repository.
- **Simulation**: CloudSim Plus v8.0.0-compat discrete-event cloudlet and datacenter model.
- **ML Engine**: Scikit-Learn / XGBoost regression approximations with MAE, RMSE, and $R^2$ metrics.
- **Streaming**: Server-Sent Events (SSE) `/api/v1/live`.
- **Containers**: Dockerfile, `docker-compose.yml`.

---

## 5. Quick Start & Local Setup

### Prerequisites
- Node.js 20+
- npm 10+
- Docker & Docker Compose (optional for containerized execution)

### Installation
```bash
git clone https://github.com/academic/adaptiveai-cloud-scheduler.git
cd adaptiveai-cloud-scheduler
npm install
```

### Running the Full-Stack Application
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

### Running Tests
Execute the full test suite (38 automated assertions):
```bash
npx tsx tests/test_scheduler_suite.ts
```

---

## 6. Docker Deployment
```bash
docker-compose up --build
```
Services spun up:
- `adaptiveai-scheduler-platform` (Port 3000)
- `postgres` (Port 5432)
- `ml-service` (Port 8000)
- `cloudsim-service` (Port 8080)

---

## 7. REST API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/v1/tasks` | External Application Task Ingestion (Requires `X-API-Key`) |
| `GET` | `/api/v1/tasks` | Retrieve Task Registry with Status Filters |
| `GET` | `/api/v1/tasks/:id` | Full 9-Step Task Lifecycle & Decision Audit |
| `GET` | `/api/v1/vms` | Real-Time VM Catalogue & Utilization |
| `PATCH` | `/api/v1/vms/:id` | Simulate VM Faults / Toggle Status |
| `GET` | `/api/v1/scheduling-decisions` | Multi-Objective Scoring Decision Matrix |
| `POST` | `/api/v1/experiments` | Execute Reproducible Simulation Experiment |
| `POST` | `/api/v1/experiments/benchmark`| Benchmark All 7 Algorithms on Identical Seed |
| `GET` | `/api/v1/live` | Server-Sent Events (SSE) Real-Time Stream |
| `GET` | `/api/health` | System & Daemons Health Check |

---

## 8. Academic Demo Walkthrough
1. **Explore the Live Scheduler**: Navigate to **Live Scheduler** in the sidebar to observe the real-time queue, VM meters, and dynamic weight updates.
2. **Submit a Computational Task**: Navigate to **Submit Task**, select **Image Processing**, and click **Submit to Scheduler Queue**.
3. **Inspect Decision Explainability**: Click on the task in the queue or live feed to inspect its candidate scoring table, dynamic weights, and CloudSim execution output.
4. **Compare Schedulers**: Open **Baseline Comparison** to inspect side-by-side charts comparing Adaptive AI against FCFS, Round Robin, Min-Min, Priority, Earliest Finish, and Fixed-Weight.
5. **Run One-Click Demo**: Click **Run Complete Demo** in the top navigation bar to enqueue 20 heterogeneous tasks and observe the full pipeline in real-time!
"# adaptive-cloud-task-scheduler" 
