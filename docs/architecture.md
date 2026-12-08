# System Architecture: AdaptiveAI Cloud Scheduler

## 1. Abstract & High-Level Design
The **AdaptiveAI Cloud Scheduler** is a full-stack, distributed cloud data center task scheduling platform designed to address the challenges of dynamic, heterogeneous application workloads. In modern hyperscale cloud environments (AWS, GCP, Azure), workloads fluctuate unpredictably in compute intensity, data size, and deadline urgency. Static or single-objective scheduling heuristics (e.g., FCFS, Round Robin, or greedy Min-Min) either cause severe cluster resource imbalance, excessive energy consumption, or high deadline violation rates.

This platform bridges external applications with an intelligent scheduler featuring:
1. **Hard-Constraint Resource Filtering** (CPU, RAM, storage, bandwidth, health)
2. **Strict Candidate Pruning** (Maximum 5 candidate VMs)
3. **Machine Learning Execution-Time Prediction** (Linear Regression, Random Forest, Gradient Boosting, XGBoost)
4. **Multi-Signal Cluster Context Analysis** (Normalized cluster load, energy pressure, cost pressure, laxity)
5. **Dynamic Objective Weighting** (Exponential sensitivity coupling across 6 objectives)
6. **Multi-Objective Normalized Scoring** ($n_k(j) \in [0, 1]$)
7. **CloudSim Plus Discrete-Event Simulation Target** (Accurate MIPS instruction processing, PowerModel, and cost modeling)
8. **Real-Time Live Audit and Monitoring** (Server-Sent Events)

---

## 2. End-to-End Pipeline Workflow

```
External Application (Image / Video / Analytics / ML)
       │
       │ POST /api/v1/tasks (X-API-Key: sk_live_...)
       ▼
REST Ingestion Gateway
       │
       ▼
PostgreSQL Database & Persistent Queue
       │
       ▼
Scheduler Evaluation Loop (Every 2.5s)
       │
       ├── 1. Priority + Deadline + Aging Queue Sort
       ├── 2. Workload Computational Profiler
       ├── 3. Hard Resource Constraint Filter
       ├── 4. Prune to Maximum 5 Candidate VMs
       ├── 5. ML Runtime Prediction Engine
       ├── 6. Cluster Context & Urgency Analyzer
       ├── 7. Dynamic Objective Weighting (exp(B · s))
       ├── 8. Multi-Objective Candidate VM Scoring
       └── 9. Argmax VM Selection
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
       └── SSE Broadcast to Live Dashboard
```
