import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { addMonths, format, subMonths } from 'date-fns';
import { useCallback, useState } from 'react';
import {
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Button, Card, TextInput, useTheme } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { EXPENSE_CATEGORIES, getCategoryIcon, INCOME_CATEGORIES } from '../../utils/categories';
import {
  deleteTransaction,
  getMonthSummary,
  getTransactionsByMonth,
  updateTransaction
} from '../../utils/database';

export default function HomeScreen() {
  const theme = useTheme();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [transactions, setTransactions] = useState([]);
  const [summary, setSummary] = useState({ income: 0, expense: 0, balance: 0 });
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [selectedTransaction, setSelectedTransaction] = useState(null);
  const [editAmount, setEditAmount] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editCategory, setEditCategory] = useState('');

  const loadData = async () => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth() + 1;
    
    const txns = await getTransactionsByMonth(year, month);
    setTransactions(txns);
    
    const smry = await getMonthSummary(year, month);
    setSummary(smry);
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [currentDate])
  );

  const handlePreviousMonth = () => {
    setCurrentDate(subMonths(currentDate, 1));
  };

  const handleNextMonth = () => {
    const nextMonth = addMonths(currentDate, 1);
    if (nextMonth <= new Date()) {
      setCurrentDate(nextMonth);
    }
  };

  const handleTransactionPress = (transaction) => {
    setSelectedTransaction(transaction);
    setEditAmount(transaction.amount.toString());
    setEditDescription(transaction.description);
    setEditCategory(transaction.category);
    setEditModalVisible(true);
  };

  const handleUpdateTransaction = async () => {
    if (!selectedTransaction || !editAmount || !editCategory) {
      Alert.alert('Error', 'Please fill all required fields');
      return;
    }

    try {
      await updateTransaction(selectedTransaction.id, {
        ...selectedTransaction,
        amount: parseFloat(editAmount),
        description: editDescription,
        category: editCategory,
      });
      setEditModalVisible(false);
      loadData();
    } catch (error) {
      Alert.alert('Error', 'Failed to update transaction');
    }
  };

  const handleDeleteTransaction = async () => {
    if (!selectedTransaction) return;

    Alert.alert(
      'Delete Transaction',
      'Are you sure you want to delete this transaction?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteTransaction(selectedTransaction.id);
              setEditModalVisible(false);
              loadData();
            } catch (error) {
              Alert.alert('Error', 'Failed to delete transaction');
            }
          },
        },
      ]
    );
  };

  const categories = selectedTransaction?.type === 'expense' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={[styles.header, { backgroundColor: theme.colors.surface }]}>
        <TouchableOpacity onPress={handlePreviousMonth} style={styles.monthButton}>
          <MaterialCommunityIcons name="chevron-left" size={32} color={theme.colors.primary} />
        </TouchableOpacity>
        <Text style={[styles.monthText, { color: theme.colors.primary }]}>
          {format(currentDate, 'MMMM yyyy')}
        </Text>
        <TouchableOpacity
          onPress={handleNextMonth}
          style={styles.monthButton}
          disabled={addMonths(currentDate, 1) > new Date()}
        >
          <MaterialCommunityIcons
            name="chevron-right"
            size={32}
            color={addMonths(currentDate, 1) > new Date() ? '#444' : theme.colors.primary}
          />
        </TouchableOpacity>
      </View>

        <View style={styles.summaryContainer}>
          <Card style={[styles.summaryCard, { borderTopColor: '#10B981', borderTopWidth: 4 }]}>
            <Card.Content style={styles.summaryCardContent}>
              <Text style={styles.summaryLabel}>Income</Text>
              <Text style={[styles.summaryValue, { color: '#10B981' }]}>{summary.income}</Text>
            </Card.Content>
          </Card>

          <Card style={[styles.summaryCard, { borderTopColor: '#EF4444', borderTopWidth: 4 }]}>
            <Card.Content style={styles.summaryCardContent}>
              <Text style={styles.summaryLabel}>Expenses</Text>
              <Text style={[styles.summaryValue, { color: '#EF4444' }]}>{summary.expense}</Text>
            </Card.Content>
          </Card>

          <Card style={[styles.summaryCard, { borderTopColor: '#8B5CF6', borderTopWidth: 4 }]}>
            <Card.Content style={styles.summaryCardContent}>
              {/*  */}
              <Text style={styles.summaryLabel}>Balance</Text>
              <Text style={[styles.summaryValue, { color: summary.balance >= 0 ? '#10B981' : '#EF4444' }]}>
                {summary.balance >= 0 ? '' : '-'}{Math.abs(summary.balance)}
              </Text>
            </Card.Content>
          </Card>
        </View>

        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginHorizontal: 10, marginTop: 5,marginBottom: 5 }}>
        <Text style={[styles.sectionTitle, { color: theme.colors.primary }]}>Transactions</Text>
        <Text style={[styles.sectionTitle, { color: theme.colors.primary }]}>{transactions.length}</Text>
      </View>
      
      <ScrollView style={styles.scrollView}>

        {transactions.length === 0 ? (
          <View style={styles.emptyContainer}>
            <MaterialCommunityIcons name="inbox" size={64} color="#666" />
            <Text style={styles.emptyText}>No transactions this month</Text>
          </View>
        ) : (
          transactions.map((transaction) => {
            const categoryInfo = getCategoryIcon(transaction.category, transaction.type);
            return (
              <TouchableOpacity
                key={transaction.id}
                onPress={() => handleTransactionPress(transaction)}
              >
                <Card style={[styles.transactionCard, { backgroundColor: theme.colors.surface }]}>
                  <Card.Content style={styles.transactionContent}>
                    <View style={styles.transactionLeft}>
                      <View
                        style={[styles.iconContainer, { backgroundColor: categoryInfo.color + '33' }]}
                      >
                        <MaterialCommunityIcons
                          name={categoryInfo.icon}
                          size={24}
                          color={categoryInfo.color}
                        />
                      </View>
                      <View style={styles.transactionInfo}>
                        <Text style={[styles.transactionDescription, { color: '#FFF' }]}>
                          {transaction.description || transaction.category}
                        </Text>
                        <Text style={styles.transactionMeta}>
                          {transaction.category} • {format(new Date(transaction.date), 'dd/MM/yyyy')}
                        </Text>
                      </View>
                    </View>
                    <Text
                      style={[
                        styles.transactionAmount,
                        { color: transaction.type === 'income' ? '#4CAF50' : '#F44336' },
                      ]}
                    >
                      {transaction.type === 'income' ? '+' : '-'}${transaction.amount.toFixed(2)}
                    </Text>
                  </Card.Content>
                </Card>
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>

      <Modal
        visible={editModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setEditModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.colors.surface }]}>
            <Text style={[styles.modalTitle, { color: theme.colors.primary }]}>Edit Transaction</Text>

            <TextInput
              label="Amount"
              value={editAmount}
              onChangeText={setEditAmount}
              keyboardType="decimal-pad"
              style={styles.input}
              mode="outlined"
            />

            <TextInput
              label="Description"
              value={editDescription}
              onChangeText={setEditDescription}
              style={styles.input}
              mode="outlined"
            />

            <Text style={[styles.categoryLabel, { color: '#AAA' }]}>Category</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryScroll}>
              {categories.map((cat) => (
                <TouchableOpacity
                  key={cat.name}
                  onPress={() => setEditCategory(cat.name)}
                  style={[
                    styles.categoryChip,
                    editCategory === cat.name && { backgroundColor: cat.color + '66' },
                  ]}
                >
                  <MaterialCommunityIcons name={cat.icon} size={20} color={cat.color} />
                  <Text style={styles.categoryChipText}>{cat.name}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <View style={styles.modalButtons}>
              <Button mode="contained" onPress={handleDeleteTransaction} buttonColor="#F44336" style={styles.modalButton}>
                Delete
              </Button>
              <Button mode="outlined" onPress={() => setEditModalVisible(false)} style={styles.modalButton}>
                Cancel
              </Button>
              <Button mode="contained" onPress={handleUpdateTransaction} style={styles.modalButton}>
                Save
              </Button>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 2,
    elevation: 4,
  },
  monthButton: {
    padding: 8,
  },
  monthText: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  scrollView: {
    flex: 1,
    marginBottom: 50,
  },
  summaryContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 12,
    paddingLeft: 7,
    paddingRight: 7,
    gap: 5,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: '#222',
    elevation: 4,
    paddingVertical: 0,
  },
  summaryCardContent: {
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  summaryLabel: {
    fontSize: 11,
    color: 'rgba(255, 255, 255, 0.8)',
    marginBottom: 4,
    textTransform: 'uppercase',
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  summaryValue: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#FFF',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginHorizontal: 16,
    // marginTop: 8,
    // marginBottom: 12,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 64,
  },
  emptyText: {
    fontSize: 16,
    color: '#666',
    marginTop: 16,
  },
  transactionCard: {
    marginHorizontal: 16,
    marginBottom: 12,
    elevation: 3,
    borderRadius: 12,
  },
  transactionContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  transactionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconContainer: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  transactionInfo: {
    flex: 1,
  },
  transactionDescription: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  transactionMeta: {
    fontSize: 12,
    color: '#888',
  },
  transactionAmount: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '90%',
    borderRadius: 12,
    padding: 24,
    maxHeight: '80%',
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  input: {
    marginBottom: 16,
  },
  categoryLabel: {
    fontSize: 14,
    marginBottom: 8,
  },
  categoryScroll: {
    marginBottom: 20,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#2A2A2A',
    marginRight: 8,
    gap: 4,
  },
  categoryChipText: {
    color: '#FFF',
    fontSize: 14,
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  modalButton: {
    flex: 1,
  },
});