# Formal Algorithms & Mathematical Formulations

## 1. Queue Priority with Aging and Urgency

To prevent starvation while honoring stringent deadlines, the persistent queue orders pending tasks by `QueuePriority`:

$$\text{QueuePriority}_i = \text{basePriority}_i + \alpha_{\text{aging}} \cdot W_i + \beta_{\text{urgency}} \cdot U_i$$

Where:
- $\text{basePriority}_i \in [1, 10]$ is the application-assigned priority.
- $W_i = (t_{\text{current}} - t_{\text{arrival}})$ is the waiting time elapsed in seconds.
- $\alpha_{\text{aging}} = 0.05$ ensures aging monotonically increases priority over time to eliminate starvation.
- $U_i \in [0, 1]$ is the normalized deadline urgency signal.
- $\beta_{\text{urgency}} = 2.0$ scales urgency during high contention.

---

## 2. Cluster Context Signal Analysis

ContextAnalyzer measures normalized system stress signals $s \in [0, 1]^6$:
1. $s_1$: Cluster Load ($L$)
2. $s_2$: Energy Pressure ($P_E$)
3. $s_3$: Cost Pressure ($P_C$)
4. $s_4$: Deadline Urgency ($U$)
5. $s_5$: Queue Pressure ($P_Q$)
6. $s_6$: Overload Fraction ($F_O$)

### Cluster Load Formulation
$$L = a_1 \cdot \overline{\text{CPU}} + a_2 \cdot \overline{\text{RAM}} + a_3 \cdot P_Q + a_4 \cdot F_O$$

Constraint: $\sum_{i=1}^4 a_i = 1.0$ (Default: $a_1=0.35, a_2=0.25, a_3=0.25, a_4=0.15$).

### Laxity and Deadline Urgency
Let $T_{\text{best}} = \min_{j \in \text{feasible}} \widehat{T}_{i,j}$ be the minimum predicted runtime across feasible candidate VMs.

The laxity factor $\lambda_i$ is defined as:
$$\lambda_i = \frac{t_{\text{deadline}} - t_{\text{current}}}{T_{\text{best}}}$$

Classification:
- $\lambda_i < 1.0 \implies \mathbf{IMPOSSIBLE}$
- $1.0 \le \lambda_i < 2.5 \implies \mathbf{AT\_RISK}$
- $\lambda_i \ge 2.5 \implies \mathbf{FEASIBLE}$

Normalized Urgency:
$$U_i = \operatorname{clip}\left(\frac{\lambda_{\max} - \lambda_i}{\lambda_{\max} - 1.0}, 0.0, 1.0\right) \quad (\lambda_{\max} = 5.0)$$

---

## 3. Dynamic Objective Weighting

Let the 6 scheduling objectives be:
$$\mathcal{K} = \{\text{Time}, \text{Utilization}, \text{LoadBalance}, \text{Energy}, \text{Cost}, \text{Deadline}\}$$

Base weights $w_{0,k}$ satisfy $\sum_k w_{0,k} = 1.0$.

Dynamic weight unnormalized adjustment:
$$w'_k = w_{0,k} \cdot \exp\left( \sum_{m=1}^6 B_{k,m} \cdot s_m \right)$$

Where $B$ is the sensitivity coupling matrix:

| Objective | $L$ (Load) | $P_E$ (Energy) | $P_C$ (Cost) | $U$ (Urgency) | $P_Q$ (Queue) | $F_O$ (Overload) |
|---|---|---|---|---|---|---|
| **Time** | +0.40 | -0.20 | -0.15 | +0.85 | +0.50 | +0.30 |
| **Utilization** | +0.35 | -0.10 | -0.10 | -0.10 | +0.25 | -0.20 |
| **LoadBalance** | +0.60 | -0.05 | -0.05 | +0.10 | +0.65 | +0.75 |
| **Energy** | -0.20 | +0.90 | +0.15 | -0.40 | -0.10 | +0.10 |
| **Cost** | -0.15 | +0.15 | +0.85 | -0.30 | -0.10 | -0.05 |
| **Deadline** | +0.20 | -0.30 | -0.20 | +1.40 | +0.40 | +0.25 |

Normalization & Bound Clipping:
$$\widetilde{w}_k = \operatorname{clip}\left( \frac{w'_k}{\sum_j w'_j}, w_{\min}, w_{\max} \right), \quad w_k = \frac{\widetilde{w}_k}{\sum_j \widetilde{w}_j}$$

---

## 4. Multi-Objective Candidate VM Scoring

For each candidate VM $j \in \{1 \dots \le 5\}$ and objective $k \in \mathcal{K}$:
All metrics are defined as minimization objectives (lower value $x_{k,j}$ is better).

Normalized sub-score:
$$n_k(j) = \begin{cases} 1.0 & \text{if } x_{k,\max} = x_{k,\min} \\ \frac{x_{k,\max} - x_{k,j}}{x_{k,\max} - x_{k,\min}} & \text{otherwise} \end{cases}$$

Composite Multi-Objective Score:
$$\operatorname{Score}(j) = \sum_{k \in \mathcal{K}} w_k \cdot n_k(j)$$

Optimal Selection:
$$j^* = \arg\max_{j \in \text{Candidates}} \operatorname{Score}(j)$$

---

## 5. CloudSim Power and Energy Model

Power consumed at time $t$ by VM $j$:
$$P_j(t) = P_{\text{idle},j} + (P_{\text{max},j} - P_{\text{idle},j}) \cdot u_j(t)$$

Total Energy consumed during task execution:
$$E_j = \int_{0}^{T_{\text{exec}}} P_j(t) \, dt \approx P_j(t) \cdot T_{\text{exec}} \quad (\text{Joules})$$
