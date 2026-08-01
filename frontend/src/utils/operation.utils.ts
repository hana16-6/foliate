export const getOperationSymbol = (type: OperationType) => {
  switch (type) {
    case 'add':
      return '+';
    case 'subtract':
      return '−';
    case 'multiply':
      return '×';
    case 'divide':
      return '÷';
  }
};

export const getOperationColor = (type: OperationType) => {
  switch (type) {
    case 'add':
      return '#52c41a';
    case 'subtract':
      return '#f5222d';
    case 'multiply':
      return '#1890ff';
    case 'divide':
      return '#fa8c16';
  }
};
