// Dataset utilities for training the ML model
// Supports SmartBugs dataset format and custom datasets

export interface DatasetEntry {
  code: string;
  label: number; // 1 for vulnerable, 0 for clean
  vulnerabilityType?: string;
  source?: string;
}

// Sample dataset based on SmartBugs and common vulnerability patterns
// In production, you would load this from a file or API
export const getSampleDataset = (): DatasetEntry[] => {
  return [
    // Vulnerable examples
    {
      code: `function withdraw() public {
        uint amount = balances[msg.sender];
        msg.sender.call{value: amount}("");
        balances[msg.sender] = 0;
    }`,
      label: 1,
      vulnerabilityType: 'reentrancy',
      source: 'sample'
    },
    {
      code: `function transfer(address to, uint amount) public {
        require(tx.origin == owner);
        balances[to] += amount;
    }`,
      label: 1,
      vulnerabilityType: 'tx_origin',
      source: 'sample'
    },
    {
      code: `function execute(address target, bytes data) public {
        target.delegatecall(data);
    }`,
      label: 1,
      vulnerabilityType: 'unsafe_delegatecall',
      source: 'sample'
    },
    {
      code: `function mint(uint amount) public {
        totalSupply += amount;
        balances[msg.sender] += amount;
    }`,
      label: 1,
      vulnerabilityType: 'missing_access_control',
      source: 'sample'
    },
    
    // Clean examples
    {
      code: `function withdraw() public nonReentrant {
        uint amount = balances[msg.sender];
        balances[msg.sender] = 0;
        require(msg.sender.call{value: amount}(""));
    }`,
      label: 0,
      vulnerabilityType: 'none',
      source: 'sample'
    },
    {
      code: `function transfer(address to, uint amount) public {
        require(msg.sender == owner);
        require(balances[msg.sender] >= amount);
        balances[msg.sender] -= amount;
        balances[to] += amount;
    }`,
      label: 0,
      vulnerabilityType: 'none',
      source: 'sample'
    },
    {
      code: `function safeExecute(address target, bytes data) public onlyOwner {
        require(whitelist[target], "Target not whitelisted");
        target.delegatecall(data);
    }`,
      label: 0,
      vulnerabilityType: 'none',
      source: 'sample'
    },
    {
      code: `function mint(uint amount) public onlyOwner {
        require(totalSupply + amount <= MAX_SUPPLY);
        totalSupply += amount;
        balances[msg.sender] += amount;
    }`,
      label: 0,
      vulnerabilityType: 'none',
      source: 'sample'
    },
  ];
};

// Load dataset from JSON file
export const loadDatasetFromFile = async (file: File): Promise<DatasetEntry[]> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const content = e.target?.result as string;
        const data = JSON.parse(content);
        
        // Support multiple formats
        if (Array.isArray(data)) {
          resolve(data);
        } else if (data.entries && Array.isArray(data.entries)) {
          resolve(data.entries);
        } else if (data.dataset && Array.isArray(data.dataset)) {
          resolve(data.dataset);
        } else {
          reject(new Error('Invalid dataset format'));
        }
      } catch (error) {
        reject(error);
      }
    };
    reader.onerror = reject;
    reader.readAsText(file);
  });
};

// Load dataset from JSONL file (one JSON object per line)
export const loadDatasetFromJSONL = async (file: File): Promise<DatasetEntry[]> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const content = e.target?.result as string;
        const lines = content.trim().split('\n');
        const entries: DatasetEntry[] = [];
        
        lines.forEach((line, index) => {
          if (line.trim()) {
            try {
              const entry = JSON.parse(line);
              entries.push(entry);
            } catch (error) {
              console.warn(`Failed to parse line ${index + 1}:`, error);
            }
          }
        });
        
        resolve(entries);
      } catch (error) {
        reject(error);
      }
    };
    reader.onerror = reject;
    reader.readAsText(file);
  });
};

// Validate dataset entry
export const validateDatasetEntry = (entry: any): entry is DatasetEntry => {
  return (
    typeof entry === 'object' &&
    typeof entry.code === 'string' &&
    (entry.label === 0 || entry.label === 1)
  );
};

// Split dataset into train/validation/test sets
export const splitDataset = (
  dataset: DatasetEntry[],
  trainRatio: number = 0.7,
  valRatio: number = 0.15
): {
  train: DatasetEntry[];
  validation: DatasetEntry[];
  test: DatasetEntry[];
} => {
  // Shuffle dataset
  const shuffled = [...dataset].sort(() => Math.random() - 0.5);
  
  const trainSize = Math.floor(shuffled.length * trainRatio);
  const valSize = Math.floor(shuffled.length * valRatio);
  
  return {
    train: shuffled.slice(0, trainSize),
    validation: shuffled.slice(trainSize, trainSize + valSize),
    test: shuffled.slice(trainSize + valSize),
  };
};

// Dataset statistics
export const getDatasetStats = (dataset: DatasetEntry[]) => {
  const vulnerable = dataset.filter(d => d.label === 1).length;
  const clean = dataset.filter(d => d.label === 0).length;
  
  return {
    total: dataset.length,
    vulnerable,
    clean,
    vulnerableRatio: vulnerable / dataset.length,
    cleanRatio: clean / dataset.length,
  };
};





