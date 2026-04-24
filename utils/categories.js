export const EXPENSE_CATEGORIES = [
  { name: 'Food', icon: 'food', color: '#FF6B6B' },
  { name: 'Transport', icon: 'car', color: '#4ECDC4' },
  { name: 'Shopping', icon: 'shopping', color: '#FFE66D' },
  { name: 'Entertainment', icon: 'gamepad-variant', color: '#A8E6CF' },
  { name: 'Bills', icon: 'file-document', color: '#FF8B94' },
  { name: 'Health', icon: 'medical-bag', color: '#C7CEEA' },
  { name: 'Education', icon: 'school', color: '#B4A7D6' },
  { name: 'Travel', icon: 'airplane', color: '#95E1D3' },
  { name: 'Other', icon: 'dots-horizontal', color: '#999999' },
];

export const INCOME_CATEGORIES = [
  { name: 'Salary', icon: 'cash', color: '#4CAF50' },
  { name: 'Business', icon: 'briefcase', color: '#2196F3' },
  { name: 'Investment', icon: 'chart-line', color: '#9C27B0' },
  { name: 'Freelance', icon: 'laptop', color: '#FF9800' },
  { name: 'Gift', icon: 'gift', color: '#E91E63' },
  { name: 'Other', icon: 'dots-horizontal', color: '#607D8B' },
];

export const getCategoryIcon = (categoryName, type) => {
  const categories = type === 'expense' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;
  const category = categories.find((cat) => cat.name === categoryName);
  return category || { icon: 'help-circle', color: '#999999' };
};
