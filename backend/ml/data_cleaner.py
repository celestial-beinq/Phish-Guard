"""Data cleaning module implementing Algorithm 3.1 on the PhiUSIIL URL dataset."""

from pathlib import Path
import pandas as pd


def load_and_clean_dataset(
    csv_path: Path,
    reverse_phiusiil_labels: bool = True,
) -> pd.DataFrame:
    """
    Execute Algorithm 3.1:
    1. Load raw dataset and retain only URL and label columns.
    2. Remove records with missing URL or invalid label (not in {0, 1}).
    3. Lowercase and strip whitespace on every URL.
    4. Remove duplicate URLs, keeping first occurrence.
    5. Reverse label y := 1 - y when using PhiUSIIL convention (legit=1, phish=0)
       so that phishing=1 and legitimate=0.
    """
    if not csv_path.exists():
        raise FileNotFoundError(
            f"Dataset file not found at '{csv_path}'. Download the PhiUSIIL Phishing URL "
            "Dataset from UCI ML Repository and place it in backend/data/raw/."
        )

    df_header = pd.read_csv(csv_path, nrows=0)
    column_lookup = {col.strip().lower(): col for col in df_header.columns}
    if "url" not in column_lookup or "label" not in column_lookup:
        raise ValueError(
            f"Expected 'URL' and 'label' columns in dataset; found {list(df_header.columns)}."
        )

    url_col = column_lookup["url"]
    label_col = column_lookup["label"]
    cleaned = pd.read_csv(csv_path, usecols=[url_col, label_col])
    cleaned = cleaned[[url_col, label_col]].copy()
    cleaned.columns = ["url", "label"]

    cleaned = cleaned.dropna(subset=["url", "label"])
    cleaned["url"] = cleaned["url"].astype(str).str.strip().str.lower()
    cleaned = cleaned[cleaned["url"] != ""]

    cleaned["label"] = pd.to_numeric(cleaned["label"], errors="coerce")
    cleaned = cleaned[cleaned["label"].isin([0, 1])].copy()
    cleaned["label"] = cleaned["label"].astype(int)

    cleaned = cleaned.drop_duplicates(subset=["url"], keep="first").reset_index(drop=True)

    if reverse_phiusiil_labels:
        # Equation 3.3: y_i := 1 - y_i so phishing = 1 and legitimate = 0
        cleaned["label"] = 1 - cleaned["label"]

    return cleaned
