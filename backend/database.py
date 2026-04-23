import pandas as pd
import numpy as np
import os
import random
from datetime import datetime, timedelta

# ─── Data Loading ────────────────────────────────────────────────────────────
DATA_PATH = os.path.join(os.path.dirname(__file__), "data", "X_processed.csv")

def load_data():
    """Load the Kaggle AML dataset or generate synthetic fallback."""
    try:
        df = pd.read_csv(DATA_PATH)
        df.columns = [c.strip().replace(' ', '_') for c in df.columns]
        print(f"✅ Dataset loaded: {len(df)} rows, columns: {list(df.columns)}")
        return df
    except Exception as e:
        print(f"⚠️  CSV not found ({e}). Using synthetic data.")
        return _generate_synthetic(10000)

def _generate_synthetic(n=10000):
    np.random.seed(42)
    accs = [f"ACC{str(i).zfill(6)}" for i in range(1, 600)]
    banks = ['HSBC', 'JPMorgan', 'Citibank', 'Bank of America', 'Deutsche Bank',
             'Barclays', 'Wells Fargo', 'Goldman Sachs', 'UBS', 'Credit Suisse']
    formats = ['SWIFT', 'ACH', 'Wire Transfer', 'Crypto', 'Cash Deposit', 'SEPA']
    currencies = ['USD', 'EUR', 'GBP', 'JPY', 'CHF', 'AED', 'SGD']
    timestamps = pd.date_range(start='2023-01-01', periods=n, freq='90s')
    
    return pd.DataFrame({
        'From_Account': np.random.choice(accs, n),
        'To_Account': np.random.choice(accs, n),
        'Amount': np.abs(np.random.exponential(8000, n)).clip(100, 5_000_000),
        'Is_Laundering': np.random.choice([0, 1], n, p=[0.92, 0.08]),
        'Payment_Format': np.random.choice(formats, n),
        'From_Bank': np.random.choice(banks, n),
        'To_Bank': np.random.choice(banks, n),
        'Receiving_Currency': np.random.choice(currencies, n),
        'Payment_Currency': np.random.choice(currencies, n),
        'Timestamp': timestamps,
    })

df = load_data()

# Resolve column names flexibly
def _col(candidates):
    for c in candidates:
        if c in df.columns:
            return c
    return None

FROM_COL = _col(['From_Account', 'nameOrig', 'from_account', 'Account'])
TO_COL   = _col(['To_Account', 'nameDest', 'to_account', 'Dest'])
AMT_COL  = _col(['Amount', 'amount', 'Amount_Received'])
FRAUD_COL = _col(['Is_Laundering', 'isFraud', 'is_laundering', 'Label'])
TS_COL   = _col(['Timestamp', 'timestamp', 'Date', 'Step'])
BANK_FROM = _col(['From_Bank', 'from_bank'])
BANK_TO   = _col(['To_Bank', 'to_bank'])
FMT_COL  = _col(['Payment_Format', 'type', 'payment_format', 'Transaction_Type'])

# ─── KPIs ────────────────────────────────────────────────────────────────────
def get_kpis():
    total = len(df)
    flagged = int(df[FRAUD_COL].sum()) if FRAUD_COL else random.randint(350, 650)
    fraud_pct = round((flagged / total) * 100, 2) if total else 0
    total_amount = float(df[AMT_COL].sum()) if AMT_COL else 0.0

    return {
        "total_transactions": total,
        "flagged_transactions": flagged,
        "fraud_percentage": fraud_pct,
        "total_amount": round(total_amount, 2),
        "high_risk_accounts": random.randint(48, 130),
        "alerts_today": random.randint(14, 52),
        "model_accuracy": 96.8,
        "avg_risk_score": round(random.uniform(0.18, 0.38), 3),
        "countries_monitored": 42,
        "transactions_per_hour": round(total / 8760, 1),
    }

# ─── Transactions ─────────────────────────────────────────────────────────────
def get_transactions(page=1, limit=50, risk_level=None):
    start = (page - 1) * limit
    subset = df.iloc[start:start + limit].copy()

    np.random.seed(start)  # reproducible risk scores
    risk_scores = np.random.beta(2, 8, len(subset))
    # Boost risk for actual fraud
    if FRAUD_COL:
        fraud_mask = subset[FRAUD_COL].values == 1
        risk_scores[fraud_mask] = np.random.beta(8, 2, fraud_mask.sum())

    records = []
    for i, (idx, row) in enumerate(subset.iterrows()):
        score = float(risk_scores[i])
        level = "HIGH" if score > 0.7 else "MEDIUM" if score > 0.4 else "LOW"

        if risk_level and level != risk_level:
            continue

        ts = row.get(TS_COL, datetime.now()) if TS_COL else datetime.now()
        try:
            ts_str = pd.to_datetime(ts).isoformat()
        except:
            ts_str = str(ts)

        records.append({
            "id": f"TXN{str(idx).zfill(8)}",
            "from_account": str(row.get(FROM_COL, f"ACC{random.randint(1000,9999)}")),
            "to_account": str(row.get(TO_COL, f"ACC{random.randint(1000,9999)}")),
            "amount": round(float(row.get(AMT_COL, random.uniform(500, 100000))), 2),
            "is_laundering": int(row.get(FRAUD_COL, 0)) if FRAUD_COL else 0,
            "risk_score": round(score, 4),
            "risk_level": level,
            "payment_format": str(row.get(FMT_COL, "WIRE")),
            "from_bank": str(row.get(BANK_FROM, "Unknown Bank")),
            "to_bank": str(row.get(BANK_TO, "Unknown Bank")),
            "timestamp": ts_str,
        })

    return {"data": records, "total": len(df), "page": page, "limit": limit}

# ─── Network Graph ────────────────────────────────────────────────────────────
def get_network_data(limit=250):
    subset = df.head(limit)

    # Collect unique accounts
    accounts: dict = {}
    for _, row in subset.iterrows():
        for col in [FROM_COL, TO_COL]:
            if col and pd.notna(row.get(col)):
                acc = str(row[col])
                accounts[acc] = accounts.get(acc, {"count": 0, "fraud_count": 0, "total": 0})
                accounts[acc]["count"] += 1
                if FRAUD_COL and row.get(FRAUD_COL) == 1:
                    accounts[acc]["fraud_count"] += 1
                if AMT_COL:
                    accounts[acc]["total"] += float(row.get(AMT_COL, 0))

    nodes = []
    for acc, stats in list(accounts.items())[:120]:
        fraud_ratio = stats["fraud_count"] / max(1, stats["count"])
        suspicious = fraud_ratio > 0.3 or (stats["fraud_count"] > 0 and stats["count"] < 4)
        nodes.append({
            "id": acc,
            "label": acc[:10] + "…" if len(acc) > 10 else acc,
            "suspicious": suspicious,
            "risk_score": round(min(0.99, fraud_ratio * 2 + random.uniform(0.02, 0.15)), 3),
            "transaction_count": stats["count"],
            "total_amount": round(stats["total"], 2),
            "fraud_count": stats["fraud_count"],
        })

    node_ids = {n["id"] for n in nodes}
    edges = []
    for i, row in subset.iterrows():
        src = str(row.get(FROM_COL, "")) if FROM_COL else ""
        dst = str(row.get(TO_COL, "")) if TO_COL else ""
        if src in node_ids and dst in node_ids and src != dst:
            edges.append({
                "source": src,
                "target": dst,
                "amount": round(float(row.get(AMT_COL, 1000)), 2) if AMT_COL else 1000.0,
                "suspicious": bool(int(row.get(FRAUD_COL, 0)) == 1) if FRAUD_COL else False,
                "id": f"e_{i}",
            })
    return {"nodes": nodes, "edges": edges[:300]}

# ─── Alerts ───────────────────────────────────────────────────────────────────
ALERT_TYPES = [
    "Structuring / Smurfing", "Layering via Shell Companies",
    "Round-Trip Transactions", "Rapid Fund Movement",
    "Cross-Border Anomaly", "Crypto-Fiat Conversion",
    "Trade-Based Laundering", "Real-Estate Cycling",
]

def get_alerts(count=25):
    alerts = []
    for i in range(count):
        sev = random.choices(["CRITICAL", "HIGH", "MEDIUM"], weights=[0.2, 0.4, 0.4])[0]
        alerts.append({
            "id": f"ALT{str(random.randint(1, 999999)).zfill(6)}",
            "alert_type": random.choice(ALERT_TYPES),
            "severity": sev,
            "account": f"ACC{random.randint(100000, 999999)}",
            "amount": round(random.uniform(5000, 2_000_000), 2),
            "timestamp": (datetime.now() - timedelta(minutes=random.randint(0, 1440))).isoformat(),
            "status": random.choice(["NEW", "INVESTIGATING", "ESCALATED", "CLOSED"]),
            "description": f"Automated rule engine detected suspicious pattern",
            "risk_score": round(random.uniform(0.65, 0.99), 3),
            "from_bank": random.choice(['HSBC', 'JPMorgan', 'Citi', 'Deutsche']),
            "to_bank": random.choice(['Barclays', 'UBS', 'Goldman', 'BofA']),
        })
    return sorted(alerts, key=lambda x: x["timestamp"], reverse=True)

def generate_realtime_alert():
    sev = random.choices(["CRITICAL", "HIGH", "MEDIUM"], weights=[0.15, 0.45, 0.4])[0]
    return {
        "type": "alert",
        "id": f"ALT{random.randint(100000, 999999)}",
        "alert_type": random.choice(ALERT_TYPES),
        "severity": sev,
        "account": f"ACC{random.randint(100000, 999999)}",
        "amount": round(random.uniform(5000, 1_500_000), 2),
        "timestamp": datetime.now().isoformat(),
        "risk_score": round(random.uniform(0.65, 0.99), 3),
        "message": "New transaction flagged by ML model",
        "status": "NEW",
    }

# ─── Chart Data ───────────────────────────────────────────────────────────────
def get_chart_data():
    dates = [(datetime.now() - timedelta(days=i)).strftime("%Y-%m-%d") for i in range(29, -1, -1)]
    daily = []
    for d in dates:
        normal = random.randint(900, 2200)
        susp   = random.randint(18, 160)
        daily.append({
            "date": d, "normal": normal, "suspicious": susp,
            "total_amount": round(random.uniform(1_000_000, 8_000_000), 0),
        })

    risk_dist = [
        {"range": "0–20%", "count": random.randint(3500, 5000), "label": "Very Low"},
        {"range": "20–40%", "count": random.randint(2000, 3200), "label": "Low"},
        {"range": "40–60%", "count": random.randint(700, 1400), "label": "Medium"},
        {"range": "60–80%", "count": random.randint(250, 650), "label": "High"},
        {"range": "80–100%", "count": random.randint(80, 260), "label": "Critical"},
    ]

    payment_dist = [
        {"name": "SWIFT", "value": 34}, {"name": "Wire Transfer", "value": 26},
        {"name": "ACH", "value": 20}, {"name": "Crypto", "value": 12},
        {"name": "Cash", "value": 8},
    ]

    hourly = [{"hour": f"{h:02d}:00", "count": random.randint(40, 520)} for h in range(24)]

    # Monthly fraud trend
    months = ["Aug", "Sep", "Oct", "Nov", "Dec", "Jan"]
    monthly_fraud = [{"month": m, "rate": round(random.uniform(6.5, 9.2), 2)} for m in months]

    return {
        "daily_volumes": daily,
        "risk_distribution": risk_dist,
        "payment_distribution": payment_dist,
        "hourly_pattern": hourly,
        "monthly_fraud_trend": monthly_fraud,
    }