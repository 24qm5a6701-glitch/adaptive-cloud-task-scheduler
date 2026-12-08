# REST API & Integration Specification

## Base URL
`http://localhost:3000/api`

## Authentication
- **External Applications**: Supply `X-API-Key: sk_live_...` header.
- **Researchers / Admins**: Supply `Authorization: Bearer <jwt>` header.

---

## 1. External Task Submission
`POST /v1/tasks`

### Request Headers
```http
Content-Type: application/json
X-API-Key: sk_live_adaptive_image_processor_key_2026
```

### Request Body
```json
{
  "externalTaskId": "APP-10001",
  "applicationId": "app_image_proc",
  "taskType": "IMAGE_PROCESSING",
  "priority": 8,
  "deadline": "2026-10-03T18:00:00Z",
  "cpuRequirement": 4,
  "ramRequirement": 8,
  "storageRequirement": 10,
  "bandwidthRequirement": 40,
  "inputSizeMb": 250,
  "estimatedOperations": 150000000,
  "executionMode": "SIMULATION",
  "metadata": {
    "source": "external-app",
    "filter": "GAUSSIAN_BLUR"
  }
}
```

### Response (201 Created)
```json
{
  "taskId": "TASK-A9B1C2D3",
  "externalTaskId": "APP-10001",
  "status": "QUEUED",
  "applicationId": "app_image_proc",
  "arrivalTime": "2026-10-03T10:16:30.000Z",
  "deadline": "2026-10-03T18:00:00.000Z",
  "message": "Task accepted by AdaptiveAI scheduling system and enqueued in persistent queue."
}
```

---

## 2. Code Integration Examples

### cURL
```bash
curl -X POST http://localhost:3000/api/v1/tasks \
  -H "Content-Type: application/json" \
  -H "X-API-Key: sk_live_adaptive_image_processor_key_2026" \
  -d '{
    "externalTaskId": "CURL-TASK-01",
    "taskType": "IMAGE_PROCESSING",
    "priority": 9,
    "cpuRequirement": 4,
    "ramRequirement": 8,
    "inputSizeMb": 300,
    "estimatedOperations": 200000000
  }'
```

### Python
```python
import requests

url = "http://localhost:3000/api/v1/tasks"
headers = {
    "X-API-Key": "sk_live_adaptive_image_processor_key_2026",
    "Content-Type": "application/json"
}
payload = {
    "externalTaskId": "PY-TASK-001",
    "taskType": "DATA_ANALYTICS",
    "priority": 8,
    "cpuRequirement": 4,
    "ramRequirement": 16,
    "inputSizeMb": 450,
    "estimatedOperations": 280000000
}

response = requests.post(url, json=payload, headers=headers)
print("Task Submitted:", response.json())
```

### JavaScript / Node.js
```javascript
const res = await fetch('http://localhost:3000/api/v1/tasks', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'X-API-Key': 'sk_live_adaptive_image_processor_key_2026'
  },
  body: JSON.stringify({
    externalTaskId: 'JS-TASK-102',
    taskType: 'VIDEO_PROCESSING',
    priority: 9,
    cpuRequirement: 8,
    ramRequirement: 16,
    inputSizeMb: 600,
    estimatedOperations: 450000000
  })
});
const data = await res.json();
console.log(data);
```
