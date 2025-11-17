# Dataset Format for ML Model Training

This document describes the dataset format required for training the vulnerability detection ML model.

## Supported Formats

### 1. JSON Format
A single JSON file containing an array of dataset entries.

### 2. JSONL Format
A file with one JSON object per line (JSON Lines format).

## Dataset Entry Structure

Each entry in the dataset must have the following structure:

```json
{
  "code": "function withdraw() public {\n  uint amount = balances[msg.sender];\n  msg.sender.call{value: amount}(\"\");\n  balances[msg.sender] = 0;\n}",
  "label": 1,
  "vulnerabilityType": "reentrancy",
  "source": "SmartBugs"
}
```

### Required Fields

- **`code`** (string): The Solidity function code to analyze. This should be a complete function body.
- **`label`** (number): Binary label indicating vulnerability status
  - `1` = Vulnerable
  - `0` = Clean/Secure

### Optional Fields

- **`vulnerabilityType`** (string): Type of vulnerability (e.g., "reentrancy", "tx_origin", "unsafe_delegatecall")
- **`source`** (string): Source of the data (e.g., "SmartBugs", "custom", "Slither")

## Example Dataset Files

### JSON Format Example

```json
[
  {
    "code": "function withdraw() public {\n  uint amount = balances[msg.sender];\n  msg.sender.call{value: amount}(\"\");\n  balances[msg.sender] = 0;\n}",
    "label": 1,
    "vulnerabilityType": "reentrancy"
  },
  {
    "code": "function withdraw() public nonReentrant {\n  uint amount = balances[msg.sender];\n  balances[msg.sender] = 0;\n  require(msg.sender.call{value: amount}(\"\"));\n}",
    "label": 0,
    "vulnerabilityType": "none"
  }
]
```

### JSONL Format Example

```jsonl
{"code": "function withdraw() public {\n  uint amount = balances[msg.sender];\n  msg.sender.call{value: amount}(\"\");\n  balances[msg.sender] = 0;\n}", "label": 1, "vulnerabilityType": "reentrancy"}
{"code": "function withdraw() public nonReentrant {\n  uint amount = balances[msg.sender];\n  balances[msg.sender] = 0;\n  require(msg.sender.call{value: amount}(\"\"));\n}", "label": 0, "vulnerabilityType": "none"}
```

## Recommended Datasets

### SmartBugs Dataset
- **URL**: https://github.com/smartbugs/smartbugs
- **Description**: A dataset of vulnerable Solidity smart contracts
- **Format**: Solidity source files with vulnerability annotations

### Slither Dataset
- **URL**: https://github.com/crytic/slither
- **Description**: Static analysis tool with vulnerability detection results
- **Format**: Can be converted to the required JSON/JSONL format

### Custom Dataset
You can create your own dataset by:
1. Collecting Solidity functions from contracts
2. Labeling them as vulnerable (1) or clean (0)
3. Formatting them according to the structure above

## Dataset Preparation Tips

1. **Balance**: Try to have a balanced dataset (similar number of vulnerable and clean examples)
2. **Diversity**: Include various vulnerability types and code patterns
3. **Quality**: Ensure labels are accurate
4. **Size**: Recommended minimum: 100+ examples, ideal: 1000+ examples
5. **Preprocessing**: Remove comments and normalize whitespace if needed

## Model Training

Once you have your dataset:
1. Navigate to the "Trainer" section in the application
2. Upload your JSON or JSONL dataset file
3. Configure training parameters (epochs, batch size, validation split)
4. Click "Train Model"
5. The trained model will be saved automatically and used for future scans

## Feature Extraction

The model extracts 38 features from each function, including:
- Code length and complexity metrics
- Vulnerability pattern counts (call, delegatecall, tx.origin, etc.)
- Safety pattern counts (require, assert, modifiers, etc.)
- Control flow features (if, for, while, return)
- State modification indicators
- External interaction features

These features are automatically extracted during training and inference.





