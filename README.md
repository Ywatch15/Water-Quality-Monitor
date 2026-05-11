# Smart Water Quality Monitor

A full-stack Smart Water Quality Monitoring System for ESP32 sensor data, local MongoDB storage, automatic WQI classification, real-time Flask ML predictions, and a live Next.js dashboard.

The Express backend stores pH, turbidity, TDS, and temperature readings. The Flask ML API loads saved models and returns instant predictions from Decision Tree, KNN, and Logistic Regression.

## Project Structure

```text
D:\WaterQualityMonitor\
|
├── backend\
|   ├── models\
|   |   └── Reading.js
|   ├── routes\
|   |   └── readings.js
|   ├── server.js
|   ├── .env
|   └── package.json
|
├── frontend\
|   ├── app\
|   |   ├── page.js
|   |   ├── layout.js
|   |   └── globals.css
|   ├── components\
|   |   ├── LiveReadings.jsx
|   |   ├── HistoryChart.jsx
|   |   ├── WQIGauge.jsx
|   |   ├── MLResult.jsx
|   |   └── StatusBar.jsx
|   ├── next.config.js
|   └── package.json
|
├── ML\
|   ├── models\
|   |   ├── decision_tree.joblib
|   |   ├── knn.joblib
|   |   ├── logistic_regression.joblib
|   |   ├── scaler.joblib
|   |   └── metadata.json
|   ├── train_and_save.py
|   ├── ml_server.py
|   └── wq_ml.py
└── README.md
```

Note: Windows paths are case-insensitive, so `cd D:\WaterQualityMonitor\ml` and `cd D:\WaterQualityMonitor\ML` both open the same existing ML folder.

## Prerequisites

- Node.js 18+
- npm
- MongoDB Community Server running locally
- Python 3.10+

## Run Everything

Open 4 terminal windows.

### Terminal 1 - MongoDB

```bash
mongod
```

If MongoDB is installed as a Windows service, it may already be running.

### Terminal 2 - Express Backend

```bash
cd D:\WaterQualityMonitor\backend
npm install
node server.js
```

Backend URL:

```text
http://localhost:5000
```

### Terminal 3 - Flask ML API

Install Python dependencies once:

```bash
pip install flask flask-cors joblib scikit-learn numpy
```

Train and save models once:

```bash
cd D:\WaterQualityMonitor\ml
python train_and_save.py
```

Start the ML API:

```bash
python ml_server.py
```

ML API URL:

```text
http://localhost:5001
```

### Terminal 4 - Next.js Frontend

```bash
cd D:\WaterQualityMonitor\frontend
npm install
npm run dev
```

Open:

```text
http://localhost:3000
```

## Backend Environment

Values are stored in `backend\.env`:

```env
MONGO_URI=mongodb://localhost:27017/waterquality
PORT=5000
ADMIN_KEY=wateradmin123
```

MongoDB creates the `waterquality` database automatically after the first reading is saved.

## ESP32 Integration

The ESP32 Arduino code should POST sensor data to:

```text
http://<YOUR_LAPTOP_LOCAL_IP>:5000/api/readings
```

Example JSON body:

```json
{
  "pH": 7.2,
  "turbidity": 0.8,
  "tds": 320,
  "temperature": 24.0
}
```

To find your laptop local IP on Windows:

```bash
ipconfig
```

Look for `IPv4 Address` under the Wi-Fi adapter. The ESP32 and laptop must be connected to the same Wi-Fi network.

## Real-Time ML Integration

The Flask API exposes:

```text
GET  http://localhost:5001/health
GET  http://localhost:5001/model-info
POST http://localhost:5001/predict
```

The Next.js app proxies Flask calls through:

```text
/ml/*
```

So the dashboard calls:

```text
/ml/health
/ml/predict
```

Example prediction request:

```bash
curl -X POST http://localhost:5001/predict \
  -H "Content-Type: application/json" \
  -d '{"pH":7.2,"turbidity":0.8,"tds":320,"temperature":24.0}'
```

Example response:

```json
{
  "predictions": {
    "decision_tree": {
      "label": "Moderate",
      "confidence": 87.5,
      "label_index": 1
    },
    "knn": {
      "label": "Safe",
      "confidence": 82.0,
      "label_index": 0
    },
    "logistic_regression": {
      "label": "Moderate",
      "confidence": 79.3,
      "label_index": 1
    }
  },
  "consensus": "Moderate",
  "wqi": 73.2,
  "input": {
    "pH": 7.2,
    "turbidity": 0.8,
    "tds": 320.0,
    "temperature": 24.0
  }
}
```

## Python ML Data Fetch Snippet

The existing Python ML file can fetch real backend data instead of synthetic data. Replace the dataset generation block in your ML workflow with:

```python
import requests
import pandas as pd

response = requests.get("http://localhost:5000/api/readings?limit=500")
data = response.json()
df = pd.DataFrame(data)[['pH','turbidity','tds','temperature']].dropna()
df.columns = ['pH', 'Turbidity_NTU', 'TDS_mgL', 'Temperature_C']
df = df.astype(float)
print(f"Fetched {len(df)} real readings from backend")
```

## Express API Endpoints

### Create Reading

Stores a reading and auto-computes `wqi` and `label`.

PowerShell:

```powershell
curl -X POST http://localhost:5000/api/readings `
  -H "Content-Type: application/json" `
  -d "{\"pH\":7.2,\"turbidity\":0.8,\"tds\":320,\"temperature\":24.0}"
```

Git Bash:

```bash
curl -X POST http://localhost:5000/api/readings \
  -H "Content-Type: application/json" \
  -d '{"pH":7.2,"turbidity":0.8,"tds":320,"temperature":24.0}'
```

### Get Readings

```bash
curl "http://localhost:5000/api/readings?limit=50"
```

### Get Latest Reading

```bash
curl http://localhost:5000/api/readings/latest
```

### Get Stats

```bash
curl http://localhost:5000/api/readings/stats
```

### Delete All Readings

Protected by the admin key header.

```bash
curl -X DELETE http://localhost:5000/api/readings -H "x-admin-key: wateradmin123"
```

## WQI Method

The backend and Flask API compute WQI with the Weighted Arithmetic WQI method.

```text
pH:          Si = 8.5,   Vi = 7.0
Turbidity:   Si = 1.0,   Vi = 0.0
TDS:         Si = 600.0, Vi = 0.0
Temperature: Si = 25.0,  Vi = 20.0
```

Backend classification:

```text
WQI <= 50    Safe
WQI <= 200   Moderate
WQI > 200    Unsafe
```

Dashboard WQI zones:

```text
0-50       Excellent
50-100     Good
100-200    Poor
200-300    Very Poor
300+       Unsuitable
```

## Scaling Guide

- MongoDB Atlas: create a free M0 cluster, add a database user, allow deployment IPs, and replace `MONGO_URI` with the Atlas connection string.
- Render backend: deploy the `backend` folder as a Node web service and set `MONGO_URI`, `PORT`, and `ADMIN_KEY`.
- Render Flask API: deploy the `ml` folder as a Python service after running `train_and_save.py` locally or including generated model files.
- Vercel frontend: deploy the `frontend` folder. Update `next.config.js` rewrite destinations from localhost to the deployed backend and ML API URLs.
- ESP32 after deployment: post to the Render backend URL, or keep using the local laptop IP for lab demonstrations.
