# Raw Dataset Directory

Place the **PhiUSIIL Phishing URL Dataset** CSV from the UCI Machine Learning Repository here as:

`PhiUSIIL_Phishing_URL_Dataset.csv`

Expected columns:
- `URL` (string)
- `label` (`1` for legitimate and `0` for phishing in raw PhiUSIIL; `ml/data_cleaner.py` reverses labels via `y := 1 - y` per Algorithm 3.1 so `1` denotes phishing and `0` denotes legitimate).
