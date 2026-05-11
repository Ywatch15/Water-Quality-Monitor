# ================================================================
# WATER QUALITY CLASSIFICATION — ML IMPLEMENTATION
# Parameters: pH, Turbidity (NTU), TDS (mg/L), Temperature (°C)
# Labels: Safe (0), Moderate (1), Unsafe (2)
# Algorithms: Decision Tree, KNN, Logistic Regression
# ================================================================

import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler, MinMaxScaler
from sklearn.tree import DecisionTreeClassifier, plot_tree
from sklearn.neighbors import KNeighborsClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (accuracy_score, classification_report,
                             confusion_matrix, ConfusionMatrixDisplay)
import warnings
warnings.filterwarnings('ignore')

# ================================================================
# STEP 1: GENERATE SYNTHETIC DATASET (based on WHO Standards)
# WHO Limits: pH 6.5-8.5, Turbidity <1 NTU, TDS <600 mg/L, Temp <25°C
# ================================================================
np.random.seed(42)
n_safe     = 200
n_moderate = 200
n_unsafe   = 200

# SAFE samples — all parameters within WHO limits
safe_pH    = np.random.uniform(6.5, 8.5, n_safe)
safe_Turb  = np.random.uniform(0.1, 1.0, n_safe)
safe_TDS   = np.random.uniform(50, 500, n_safe)
safe_Temp  = np.random.uniform(10, 25, n_safe)

# MODERATE samples — one or two params slightly outside limits
mod_pH     = np.random.uniform(6.0, 9.0, n_moderate)
mod_Turb   = np.random.uniform(1.0, 5.0, n_moderate)
mod_TDS    = np.random.uniform(400, 900, n_moderate)
mod_Temp   = np.random.uniform(20, 35, n_moderate)

# UNSAFE samples — params clearly outside safe limits
uns_pH     = np.concatenate([np.random.uniform(3.0, 5.5, n_unsafe//2),
                              np.random.uniform(9.5, 12.0, n_unsafe//2)])
uns_Turb   = np.random.uniform(5.0, 50.0, n_unsafe)
uns_TDS    = np.random.uniform(800, 2000, n_unsafe)
uns_Temp   = np.random.uniform(35, 50, n_unsafe)

# Combine all into one DataFrame
pH    = np.concatenate([safe_pH, mod_pH, uns_pH])
Turb  = np.concatenate([safe_Turb, mod_Turb, uns_Turb])
TDS   = np.concatenate([safe_TDS, mod_TDS, uns_TDS])
Temp  = np.concatenate([safe_Temp, mod_Temp, uns_Temp])
label = np.array([0]*n_safe + [1]*n_moderate + [2]*n_unsafe)

df = pd.DataFrame({
    'pH': pH,
    'Turbidity_NTU': Turb,
    'TDS_mgL': TDS,
    'Temperature_C': Temp,
    'Label': label
})
label_names = {0: 'Safe', 1: 'Moderate', 2: 'Unsafe'}
df['Quality'] = df['Label'].map(label_names)

print("=" * 55)
print("  DATASET OVERVIEW")
print("=" * 55)
print(df[['pH','Turbidity_NTU','TDS_mgL','Temperature_C']].describe().round(2))
print(f"\nClass Distribution:\n{df['Quality'].value_counts()}")

# ================================================================
# STEP 2: WQI COMPUTATION (Weighted Arithmetic Method)
# Based on Tyagi et al. (2013) and WHO Standards
# ================================================================
# WHO Standard values (Si) and Ideal values (Vi)
standards = {
    'pH':             {'Si': 8.5,   'Vi': 7.0,   'Wi_raw': 0.222},
    'Turbidity_NTU':  {'Si': 1.0,   'Vi': 0.0,   'Wi_raw': 0.286},
    'TDS_mgL':        {'Si': 600.0, 'Vi': 0.0,   'Wi_raw': 0.200},
    'Temperature_C':  {'Si': 25.0,  'Vi': 20.0,  'Wi_raw': 0.111},
}

# Proportionality constant K = 1 / sum(1/Si)
sum_inv_Si = sum(1/v['Si'] for v in standards.values())
K = 1 / sum_inv_Si

# Unit weights Wi = K / Si
for param in standards:
    standards[param]['Wi'] = K / standards[param]['Si']

# Quality Rating Qi = [(Ci - Vi) / (Si - Vi)] * 100
def compute_WQI(row):
    WQI = 0
    for param, vals in standards.items():
        Ci = row[param]
        Vi = vals['Vi']
        Si = vals['Si']
        Wi = vals['Wi']
        Qi = ((Ci - Vi) / (Si - Vi)) * 100
        WQI += Wi * Qi
    return WQI

df['WQI'] = df.apply(compute_WQI, axis=1)

# WQI Classification
def classify_WQI(wqi):
    if wqi <= 50:   return 'Excellent'
    elif wqi <= 100: return 'Good'
    elif wqi <= 200: return 'Poor'
    elif wqi <= 300: return 'Very Poor'
    else:            return 'Unsuitable'

df['WQI_Class'] = df['WQI'].apply(classify_WQI)
print(f"\nWQI Range: {df['WQI'].min():.2f} to {df['WQI'].max():.2f}")
print(f"WQI Mean: {df['WQI'].mean():.2f}")

# ================================================================
# STEP 3: DATA PREPROCESSING
# ================================================================
X = df[['pH', 'Turbidity_NTU', 'TDS_mgL', 'Temperature_C']].values
y = df['Label'].values

# 70-30 Train-Test Split (as specified in project)
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.30, random_state=42, stratify=y
)

# Feature Scaling (important for KNN and Logistic Regression)
scaler = StandardScaler()
X_train_sc = scaler.fit_transform(X_train)
X_test_sc  = scaler.transform(X_test)

print(f"\nTraining samples : {X_train.shape[0]} (70%)")
print(f"Testing samples  : {X_test.shape[0]} (30%)")

# ================================================================
# STEP 4: TRAIN ALL THREE MODELS
# ================================================================

# --- Model 1: Decision Tree ---
dt_model = DecisionTreeClassifier(
    criterion='gini',
    max_depth=5,          # prevents overfitting
    min_samples_split=5,
    random_state=42
)
dt_model.fit(X_train, y_train)   # Decision Tree doesn't need scaling
dt_pred  = dt_model.predict(X_test)
dt_acc   = accuracy_score(y_test, dt_pred) * 100

# --- Model 2: K-Nearest Neighbours ---
knn_model = KNeighborsClassifier(
    n_neighbors=5,        # k=5 is standard starting point
    metric='euclidean'
)
knn_model.fit(X_train_sc, y_train)   # KNN needs scaled data
knn_pred = knn_model.predict(X_test_sc)
knn_acc  = accuracy_score(y_test, knn_pred) * 100

# --- Model 3: Logistic Regression ---
lr_model = LogisticRegression(
    max_iter=1000,
    solver='lbfgs',
    random_state=42
)
lr_model.fit(X_train_sc, y_train)    # LR needs scaled data
lr_pred  = lr_model.predict(X_test_sc)
lr_acc   = accuracy_score(y_test, lr_pred) * 100

# ================================================================
# STEP 5: PRINT RESULTS
# ================================================================
print("\n" + "=" * 55)
print("  MODEL ACCURACY COMPARISON")
print("=" * 55)
print(f"  Decision Tree     : {dt_acc:.2f}%")
print(f"  KNN (k=5)         : {knn_acc:.2f}%")
print(f"  Logistic Regression: {lr_acc:.2f}%")
print("=" * 55)

print("\n--- Decision Tree Classification Report ---")
print(classification_report(y_test, dt_pred,
      target_names=['Safe','Moderate','Unsafe']))

print("\n--- KNN Classification Report ---")
print(classification_report(y_test, knn_pred,
      target_names=['Safe','Moderate','Unsafe']))

print("\n--- Logistic Regression Classification Report ---")
print(classification_report(y_test, lr_pred,
      target_names=['Safe','Moderate','Unsafe']))

# ================================================================
# STEP 6: VISUALIZATIONS (all saved as PNG files)
# ================================================================
colors = ['#2ecc71', '#f39c12', '#e74c3c']   # green, orange, red

# --- Plot 1: Class Distribution Pie Chart ---
fig, ax = plt.subplots(figsize=(6, 6))
counts = df['Quality'].value_counts()
ax.pie(counts.values, labels=counts.index, colors=colors,
       autopct='%1.1f%%', startangle=90, textprops={'fontsize': 12})
ax.set_title('Dataset Class Distribution', fontsize=14, fontweight='bold')
plt.tight_layout()
plt.savefig('plot1_class_distribution.png', dpi=150, bbox_inches='tight')
plt.show()
print("Saved: plot1_class_distribution.png")

# --- Plot 2: WQI Distribution by Class ---
fig, ax = plt.subplots(figsize=(8, 5))
for label_val, label_str, color in zip([0,1,2], ['Safe','Moderate','Unsafe'], colors):
    subset = df[df['Label'] == label_val]['WQI']
    ax.hist(subset, bins=30, alpha=0.6, color=color, label=label_str)
ax.set_xlabel('WQI Value', fontsize=12)
ax.set_ylabel('Frequency', fontsize=12)
ax.set_title('WQI Distribution by Water Quality Class', fontsize=14, fontweight='bold')
ax.legend()
plt.tight_layout()
plt.savefig('plot2_wqi_distribution.png', dpi=150, bbox_inches='tight')
plt.show()
print("Saved: plot2_wqi_distribution.png")

# --- Plot 3: Parameter Distributions (Box Plots) ---
fig, axes = plt.subplots(2, 2, figsize=(12, 8))
params = ['pH', 'Turbidity_NTU', 'TDS_mgL', 'Temperature_C']
for ax, param in zip(axes.flatten(), params):
    data_to_plot = [df[df['Label']==i][param].values for i in [0,1,2]]
    bp = ax.boxplot(data_to_plot, patch_artist=True,
                    labels=['Safe', 'Moderate', 'Unsafe'])
    for patch, color in zip(bp['boxes'], colors):
        patch.set_facecolor(color)
        patch.set_alpha(0.7)
    ax.set_title(param.replace('_', ' '), fontsize=12, fontweight='bold')
    ax.set_ylabel('Value')
    ax.grid(axis='y', alpha=0.3)
plt.suptitle('Parameter Distribution by Water Quality Class',
             fontsize=14, fontweight='bold', y=1.01)
plt.tight_layout()
plt.savefig('plot3_parameter_boxplots.png', dpi=150, bbox_inches='tight')
plt.show()
print("Saved: plot3_parameter_boxplots.png")

# --- Plot 4: Confusion Matrices (all 3 models side by side) ---
fig, axes = plt.subplots(1, 3, figsize=(15, 4))
models_info = [
    ('Decision Tree', dt_pred, dt_acc),
    ('KNN (k=5)',     knn_pred, knn_acc),
    ('Logistic Reg.', lr_pred, lr_acc),
]
for ax, (name, preds, acc) in zip(axes, models_info):
    cm = confusion_matrix(y_test, preds)
    disp = ConfusionMatrixDisplay(cm, display_labels=['Safe','Mod.','Unsafe'])
    disp.plot(ax=ax, colorbar=False, cmap='Blues')
    ax.set_title(f'{name}\nAccuracy: {acc:.1f}%', fontsize=11, fontweight='bold')
plt.suptitle('Confusion Matrices — All Three Models', fontsize=13, fontweight='bold')
plt.tight_layout()
plt.savefig('plot4_confusion_matrices.png', dpi=150, bbox_inches='tight')
plt.show()
print("Saved: plot4_confusion_matrices.png")

# --- Plot 5: Accuracy Comparison Bar Chart ---
fig, ax = plt.subplots(figsize=(7, 5))
model_names = ['Decision Tree', 'KNN (k=5)', 'Logistic Regression']
accuracies  = [dt_acc, knn_acc, lr_acc]
bar_colors  = ['#3498db', '#9b59b6', '#e67e22']
bars = ax.bar(model_names, accuracies, color=bar_colors,
              edgecolor='black', linewidth=0.8, width=0.5)
for bar, acc in zip(bars, accuracies):
    ax.text(bar.get_x() + bar.get_width()/2, bar.get_height() + 0.3,
            f'{acc:.1f}%', ha='center', va='bottom', fontweight='bold', fontsize=11)
ax.set_ylim(0, 110)
ax.set_ylabel('Accuracy (%)', fontsize=12)
ax.set_title('ML Model Accuracy Comparison', fontsize=14, fontweight='bold')
ax.grid(axis='y', alpha=0.3)
plt.tight_layout()
plt.savefig('plot5_accuracy_comparison.png', dpi=150, bbox_inches='tight')
plt.show()
print("Saved: plot5_accuracy_comparison.png")

# --- Plot 6: Decision Tree Visualization ---
fig, ax = plt.subplots(figsize=(16, 8))
plot_tree(dt_model, ax=ax,
          feature_names=['pH','Turbidity','TDS','Temperature'],
          class_names=['Safe','Moderate','Unsafe'],
          filled=True, rounded=True, fontsize=9,
          impurity=False, proportion=False)
plt.title('Decision Tree Structure (max_depth=5)',
          fontsize=13, fontweight='bold')
plt.tight_layout()
plt.savefig('plot6_decision_tree.png', dpi=150, bbox_inches='tight')
plt.show()
print("Saved: plot6_decision_tree.png")

# --- Plot 7: Feature Importance (from Decision Tree) ---
fig, ax = plt.subplots(figsize=(7, 4))
importances = dt_model.feature_importances_
feat_names  = ['pH', 'Turbidity (NTU)', 'TDS (mg/L)', 'Temperature (°C)']
sorted_idx  = np.argsort(importances)[::-1]
ax.bar([feat_names[i] for i in sorted_idx],
       [importances[i]*100 for i in sorted_idx],
       color=['#3498db','#2ecc71','#e74c3c','#f39c12'])
ax.set_ylabel('Importance (%)', fontsize=12)
ax.set_title('Feature Importance — Decision Tree', fontsize=13, fontweight='bold')
ax.grid(axis='y', alpha=0.3)
plt.tight_layout()
plt.savefig('plot7_feature_importance.png', dpi=150, bbox_inches='tight')
plt.show()
print("Saved: plot7_feature_importance.png")

# --- Plot 8: Moving Mean Filter Demo (Signal Noise Reduction) ---
np.random.seed(10)
t    = np.arange(0, 100)
raw  = 7.0 + 0.3*np.sin(0.2*t) + np.random.normal(0, 0.15, len(t))
window = 5
smooth = pd.Series(raw).rolling(window=window, center=True).mean()

fig, ax = plt.subplots(figsize=(10, 4))
ax.plot(t, raw,    color='lightcoral', alpha=0.7, linewidth=1, label='Raw pH Signal')
ax.plot(t, smooth, color='darkred',   linewidth=2, label=f'Moving Mean (window={window})')
ax.set_xlabel('Sample Index', fontsize=11)
ax.set_ylabel('pH Value', fontsize=11)
ax.set_title('Moving Mean Filter — Noise Reduction on pH Signal',
             fontsize=13, fontweight='bold')
ax.legend(fontsize=10)
ax.grid(alpha=0.3)
plt.tight_layout()
plt.savefig('plot8_moving_mean_filter.png', dpi=150, bbox_inches='tight')
plt.show()
print("Saved: plot8_moving_mean_filter.png")

# ================================================================
# STEP 7: PREDICTION ON NEW SAMPLE (Simulating Real-Time Input)
# ================================================================
print("\n" + "=" * 55)
print("  REAL-TIME PREDICTION TEST (Gomti River Sample)")
print("=" * 55)

# These values match your Chapter 5 Gomti River case study readings
gomti_samples = pd.DataFrame({
    'pH':             [7.2,  6.1,  9.8],
    'Turbidity_NTU':  [0.8,  3.5, 12.0],
    'TDS_mgL':        [320,  680, 1450],
    'Temperature_C':  [24.0, 28.5, 38.0],
    'Location':       ['Site 1 (Upstream)', 'Site 2 (Mid)', 'Site 3 (Industrial)']
})

# Compute WQI for new samples
gomti_samples['WQI'] = gomti_samples.apply(compute_WQI, axis=1)
gomti_samples['WQI_Class'] = gomti_samples['WQI'].apply(classify_WQI)

# Scale and predict
X_new_sc = scaler.transform(
    gomti_samples[['pH','Turbidity_NTU','TDS_mgL','Temperature_C']].values
)

# Use best performing model (typically Decision Tree for this data)
gomti_samples['DT_Prediction']  = [label_names[p] for p in dt_model.predict(
    gomti_samples[['pH','Turbidity_NTU','TDS_mgL','Temperature_C']].values)]
gomti_samples['KNN_Prediction'] = [label_names[p] for p in knn_model.predict(X_new_sc)]
gomti_samples['LR_Prediction']  = [label_names[p] for p in lr_model.predict(X_new_sc)]

print(gomti_samples[['Location','pH','Turbidity_NTU','TDS_mgL',
                      'Temperature_C','WQI','WQI_Class',
                      'DT_Prediction','KNN_Prediction','LR_Prediction']].to_string(index=False))

print("\n✓ All plots saved. ML pipeline complete.")