import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import {
  addMonths,
  format,
  subMonths,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  addDays,
  isSameMonth,
  isToday,
  isSameDay,
} from "date-fns";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import { useCallback, useState } from "react";
import {
  Alert,
  Dimensions,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { BarChart } from "react-native-gifted-charts";
import { Button, Card, useTheme } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";
import { utils, write } from "xlsx";
import { getCategoryIcon } from "../../utils/categories";
import {
  getExpenseBreakdown,
  getIncomeBreakdown,
  getMonthSummary,
  getSavingsSummary,
  getTransactionsByMonth,
  setSavingsPercentage,
} from "../../utils/database";

const screenWidth = Dimensions.get("window").width;

export default function ChartsScreen() {
  const theme = useTheme();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [summary, setSummary] = useState({ income: 0, expense: 0, balance: 0 });
  const [expensePieData, setExpensePieData] = useState([]);
  const [incomePieData, setIncomePieData] = useState([]);
  const [isExporting, setIsExporting] = useState(false);
  const [savingsData, setSavingsData] = useState({
    percentage: 0,
    targetSavings: 0,
    actualSavings: 0,
    savingsProgress: 0,
    isOnTrack: false,
  });
  const [selectedPercentage, setSelectedPercentage] = useState(0);

  const loadData = async () => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth() + 1;

    const smry = await getMonthSummary(year, month);
    setSummary(smry);

    // Load expense breakdown
    const expenseBreakdown = await getExpenseBreakdown(year, month);
    if (expenseBreakdown.length > 0) {
      const expenseChartData = expenseBreakdown.map((item) => {
        const categoryInfo = getCategoryIcon(item.category, "expense");
        return {
          value: Number(item.total) || 0,
          text: item.category,
          color: categoryInfo.color,
        };
      });
      setExpensePieData(expenseChartData);
    } else {
      setExpensePieData([]);
    }

    // Load income breakdown
    const incomeBreakdown = await getIncomeBreakdown(year, month);
    if (incomeBreakdown.length > 0) {
      const incomeChartData = incomeBreakdown.map((item) => {
        const categoryInfo = getCategoryIcon(item.category, "income");
        return {
          value: Number(item.total) || 0,
          text: item.category,
          color: categoryInfo.color,
        };
      });
      setIncomePieData(incomeChartData);
    } else {
      setIncomePieData([]);
    }

    // Load savings data
    const savings = await getSavingsSummary(year, month);
    setSavingsData(savings);
    setSelectedPercentage(savings.percentage);
  };

  const handleSavingsPercentageChange = async (percentage) => {
    setSelectedPercentage(percentage);
  };

  const handleSaveSavingsGoal = async () => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth() + 1;
    await setSavingsPercentage(year, month, selectedPercentage);
    loadData();
    Alert.alert(
      "Success",
      `Savings goal set to ${selectedPercentage}% of your income`,
    );
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [currentDate]),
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

  const handleExportToExcel = async () => {
    try {
      setIsExporting(true);
      const year = currentDate.getFullYear();
      const month = currentDate.getMonth() + 1;

      const transactions = await getTransactionsByMonth(year, month);

      if (transactions.length === 0) {
        Alert.alert("No Data", "No transactions to export for this month");
        setIsExporting(false);
        return;
      }

      // Prepare data for Excel
      const excelData = transactions.map((txn) => ({
        Date: format(new Date(txn.date), "dd/MM/yyyy"),
        Type: txn.type.charAt(0).toUpperCase() + txn.type.slice(1),
        Category: txn.category,
        Description: txn.description || "-",
        Amount: `$${txn.amount.toFixed(2)}`,
      }));

      // Add summary at the end
      excelData.push(
        { Date: "", Type: "", Category: "", Description: "", Amount: "" },
        {
          Date: "Summary",
          Type: "",
          Category: "",
          Description: "",
          Amount: "",
        },
        {
          Date: "Total Income",
          Type: "",
          Category: "",
          Description: "",
          Amount: `$${summary.income.toFixed(2)}`,
        },
        {
          Date: "Total Expenses",
          Type: "",
          Category: "",
          Description: "",
          Amount: `$${summary.expense.toFixed(2)}`,
        },
        {
          Date: "Balance",
          Type: "",
          Category: "",
          Description: "",
          Amount: `$${summary.balance.toFixed(2)}`,
        },
      );

      // Create worksheet
      const ws = utils.json_to_sheet(excelData);
      const wb = utils.book_new();
      utils.book_append_sheet(wb, ws, "Transactions");

      // Write to file
      const wbout = write(wb, { type: "base64", bookType: "xlsx" });
      const fileName = `MoneyTracker_${format(currentDate, "MMM_yyyy")}.xlsx`;
      const fileUri = FileSystem.documentDirectory + fileName;

      await FileSystem.writeAsStringAsync(fileUri, wbout, {
        encoding: "base64",
      });

      // Share the file
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(fileUri, {
          mimeType:
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          dialogTitle: "Export Transactions",
        });
      } else {
        Alert.alert("Success", `File saved to: ${fileUri}`);
      }

      setIsExporting(false);
    } catch (error) {
      console.error("Export error:", error);
      Alert.alert("Error", "Failed to export transactions");
      setIsExporting(false);
    }
  };

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: theme.colors.background }]}
    >
      <View style={[styles.header, { backgroundColor: theme.colors.surface }]}>
        <TouchableOpacity
          onPress={handlePreviousMonth}
          style={styles.monthButton}
        >
          <MaterialCommunityIcons
            name="chevron-left"
            size={32}
            color={theme.colors.primary}
          />
        </TouchableOpacity>
        <Text style={[styles.monthText, { color: theme.colors.primary }]}>
          {format(currentDate, "MMMM yyyy")}
        </Text>
        <TouchableOpacity
          onPress={handleNextMonth}
          style={styles.monthButton}
          disabled={addMonths(currentDate, 1) > new Date()}
        >
          <MaterialCommunityIcons
            name="chevron-right"
            size={32}
            color={
              addMonths(currentDate, 1) > new Date()
                ? "#444"
                : theme.colors.primary
            }
          />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scrollView}>
        <View style={styles.summaryContainer}>
          <Card
            style={[
              styles.summaryCard,
              { borderTopColor: "#10B981", borderTopWidth: 4 },
            ]}
          >
            <Card.Content>
              <Text style={styles.summaryLabel}>Income</Text>
              <Text style={[styles.summaryValue, { color: "#10B981" }]}>
                {summary.income}
              </Text>
            </Card.Content>
          </Card>

          <Card
            style={[
              styles.summaryCard,
              { borderTopColor: "#EF4444", borderTopWidth: 4 },
            ]}
          >
            <Card.Content>
              <Text style={styles.summaryLabel}>Expenses</Text>
              <Text style={[styles.summaryValue, { color: "#EF4444" }]}>
                {summary.expense}
              </Text>
            </Card.Content>
          </Card>

          <Card
            style={[
              styles.summaryCard,
              { borderTopColor: "#8B5CF6", borderTopWidth: 4 },
            ]}
          >
            <Card.Content>
              <Text style={styles.summaryLabel}>Balance</Text>
              <Text
                style={[
                  styles.summaryValue,
                  { color: summary.balance >= 0 ? "#10B981" : "#EF4444" },
                ]}
              >
                {summary.balance >= 0 ? "" : "-"}
                {Math.abs(summary.balance)}
              </Text>
            </Card.Content>
          </Card>
        </View>

        {/* Savings Goal Card */}
        <Card
          style={[
            styles.savingsCard,
            { backgroundColor: theme.colors.surface },
          ]}
        >
          <Card.Content>
            <View style={styles.savingsHeader}>
              <MaterialCommunityIcons
                name="piggy-bank"
                size={28}
                color="#F59E0B"
              />
              <Text style={styles.savingsTitle}>Savings Goal</Text>
            </View>

            <Text style={styles.savingsSubtitle}>
              Set how much you want to save this month
            </Text>

            <View style={styles.percentageContainer}>
              <View style={styles.percentageButtons}>
                {[5, 10, 15, 20, 25, 30, 40, 50,60,65,70,75].map((pct) => {
                  const savingAmount = (summary.income * pct) / 100;
                  return (
                    <TouchableOpacity
                      key={pct}
                      style={[
                        styles.percentageChip,
                        selectedPercentage === pct &&
                          styles.percentageChipActive,
                      ]}
                      onPress={() => handleSavingsPercentageChange(pct)}
                    >
                      <Text
                        style={[
                          styles.percentageChipText,
                          selectedPercentage === pct &&
                            styles.percentageChipTextActive,
                        ]}
                      >
                        {pct}%
                      </Text>
                      {summary.income > 0 && (
                        <Text
                          style={[
                            styles.percentageChipAmount,
                            selectedPercentage === pct &&
                              styles.percentageChipTextActive,
                          ]}
                        >
                          {savingAmount.toFixed(0)}
                        </Text>
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>

              {selectedPercentage !== savingsData.percentage && (
                <Button
                  mode="contained"
                  onPress={handleSaveSavingsGoal}
                  style={styles.saveSavingsButton}
                  buttonColor="#F59E0B"
                >
                  Set Goal
                </Button>
              )}
            </View>

            {savingsData.percentage > 0 && summary.income > 0 && (
              <View style={styles.savingsProgressContainer}>
                <View style={styles.savingsInfoRow}>
                  <Text style={styles.savingsInfoLabel}>
                    Target ({savingsData.percentage}% of income)
                  </Text>
                  <Text style={styles.savingsInfoValue}>
                    {savingsData.targetSavings}
                  </Text>
                </View>
                <View style={styles.savingsInfoRow}>
                  <Text style={styles.savingsInfoLabel}>Balance</Text>
                  <Text
                    style={[
                      styles.savingsInfoValue,
                      { color: savingsData.isOnTrack ? "#10B981" : "#EF4444" },
                    ]}
                  >
                    {savingsData.actualSavings}
                  </Text>
                </View>
                                  <View
                    style={{
                      height: 1,
                      backgroundColor: "#10B981",
                      marginVertical: 2,
                    }}
                  />
                <View style={styles.savingsInfoRow}>

                  <Text style={styles.savingsInfoLabel}>
                    {savingsData.actualSavings >= savingsData.targetSavings
                      ? "Spendable"
                      : "Needed"}
                  </Text>
                  <Text
                    style={[
                      styles.savingsInfoValue,
                      {
                        color:
                          savingsData.actualSavings >= savingsData.targetSavings
                            ? "#10B981"
                            : "#EF4444",
                      },
                    ]}
                  >
                    {Math.abs(
                      savingsData.actualSavings - savingsData.targetSavings,
                    )}
                  </Text>
                </View>

                <View style={styles.progressBarContainer}>
                  <View style={styles.progressBarBackground}>
                    <View
                      style={[
                        styles.progressBarFill,
                        {
                          width: `${Math.min(savingsData.savingsProgress, 100)}%`,
                          backgroundColor: savingsData.isOnTrack
                            ? "#10B981"
                            : "#F59E0B",
                        },
                      ]}
                    />
                  </View>
                  <Text style={styles.progressText}>
                    {savingsData.savingsProgress.toFixed(0)}%
                  </Text>
                </View>

                <View style={styles.savingsStatus}>
                  <MaterialCommunityIcons
                    name={
                      savingsData.isOnTrack ? "check-circle" : "alert-circle"
                    }
                    size={20}
                    color={savingsData.isOnTrack ? "#10B981" : "#F59E0B"}
                  />
                  <Text
                    style={[
                      styles.savingsStatusText,
                      { color: savingsData.isOnTrack ? "#10B981" : "#F59E0B" },
                    ]}
                  >
                    {savingsData.isOnTrack
                      ? "Great! You are on track with your savings goal!"
                      : `Save ${savingsData.targetSavings - savingsData.actualSavings} more to reach your goal`}
                  </Text>
                </View>
              </View>
            )}

            {savingsData.percentage === 0 && (
              <View style={styles.noGoalContainer}>
                <Text style={styles.noGoalText}>
                  Select a percentage above to set your savings goal
                </Text>
              </View>
            )}
          </Card.Content>
        </Card>

        <Button
          mode="contained"
          onPress={handleExportToExcel}
          loading={isExporting}
          disabled={isExporting}
          icon="download"
          style={styles.exportButton}
          contentStyle={styles.exportButtonContent}
        >
          Export to Excel
        </Button>

        <Card
          style={[styles.chartCard, { backgroundColor: theme.colors.surface }]}
        >
          <Card.Content>
            <Text style={[styles.chartTitle, { color: "#EF4444" }]}>
              Expense Breakdown
            </Text>
            {expensePieData.length > 0 ? (
              <View style={styles.chartContainer}>
                <BarChart
                  data={expensePieData.map((item) => ({
                    value: item.value,
                    label: item.text.substring(0, 6),
                    frontColor: item.color,
                    topLabelComponent: () => (
                      <Text style={styles.barTopLabel}>
                        ${item.value.toFixed(0)}
                      </Text>
                    ),
                  }))}
                  barWidth={35}
                  spacing={20}
                  roundedTop
                  roundedBottom
                  xAxisThickness={1}
                  yAxisThickness={1}
                  xAxisColor="#444"
                  yAxisColor="#444"
                  yAxisTextStyle={{ color: "#888", fontSize: 10 }}
                  xAxisLabelTextStyle={{ color: "#888", fontSize: 9 }}
                  noOfSections={4}
                  maxValue={
                    Math.max(...expensePieData.map((d) => d.value)) * 1.2
                  }
                  isAnimated
                />
                <View style={styles.legend}>
                  {expensePieData.map((item, index) => (
                    <View key={index} style={styles.legendItem}>
                      <View
                        style={[
                          styles.legendColor,
                          { backgroundColor: item.color },
                        ]}
                      />
                      <Text style={styles.legendText}>
                        {item.text}: ${item.value.toFixed(2)}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            ) : (
              <View style={styles.emptyChart}>
                <MaterialCommunityIcons
                  name="chart-bar"
                  size={64}
                  color="#666"
                />
                <Text style={styles.emptyChartText}>
                  No expenses this month
                </Text>
              </View>
            )}
          </Card.Content>
        </Card>

        <Card
          style={[styles.chartCard, { backgroundColor: theme.colors.surface }]}
        >
          <Card.Content>
            <Text style={[styles.chartTitle, { color: "#10B981" }]}>
              Income Breakdown
            </Text>
            {incomePieData.length > 0 ? (
              <View style={styles.chartContainer}>
                <BarChart
                  data={incomePieData.map((item) => ({
                    value: item.value,
                    label: item.text.substring(0, 6),
                    frontColor: item.color,
                    topLabelComponent: () => (
                      <Text style={styles.barTopLabel}>
                        ${item.value.toFixed(0)}
                      </Text>
                    ),
                  }))}
                  barWidth={35}
                  spacing={20}
                  roundedTop
                  roundedBottom
                  xAxisThickness={1}
                  yAxisThickness={1}
                  xAxisColor="#444"
                  yAxisColor="#444"
                  yAxisTextStyle={{ color: "#888", fontSize: 10 }}
                  xAxisLabelTextStyle={{ color: "#888", fontSize: 9 }}
                  noOfSections={4}
                  maxValue={
                    Math.max(...incomePieData.map((d) => d.value)) * 1.2
                  }
                  isAnimated
                />
                <View style={styles.legend}>
                  {incomePieData.map((item, index) => (
                    <View key={index} style={styles.legendItem}>
                      <View
                        style={[
                          styles.legendColor,
                          { backgroundColor: item.color },
                        ]}
                      />
                      <Text style={styles.legendText}>
                        {item.text}: ${item.value.toFixed(2)}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            ) : (
              <View style={styles.emptyChart}>
                <MaterialCommunityIcons
                  name="chart-bar"
                  size={64}
                  color="#666"
                />
                <Text style={styles.emptyChartText}>No income this month</Text>
              </View>
            )}
          </Card.Content>
        </Card>

        {/* Mini Calendar */}
        <Card
          style={[
            styles.calendarCard,
            { backgroundColor: theme.colors.surface },
          ]}
        >
          <Card.Content>
            <Text style={styles.calendarTitle}>
              {format(currentDate, "MMMM yyyy")}
            </Text>

            {/* Week Headers */}
            <View style={styles.weekHeader}>
              {["Sun *", "Mon", "Tue", "Wed *", "Thu", "Fri", "Sat *"].map(
                (day, index) => (
                  <Text
                    key={day}
                    style={[
                      styles.weekHeaderText,
                      index === 0 && styles.sundayText,
                    ]}
                  >
                    {day}
                  </Text>
                ),
              )}
            </View>

            {/* Calendar Days Grid */}
            <View style={styles.calendarGrid}>
              {(() => {
                const monthStart = startOfMonth(currentDate);
                const monthEnd = endOfMonth(monthStart);
                const calendarStart = startOfWeek(monthStart);
                const calendarEnd = endOfWeek(monthEnd);

                const days = [];
                let day = calendarStart;

                while (day <= calendarEnd) {
                  days.push(day);
                  day = addDays(day, 1);
                }

                return days.map((dayItem, index) => {
                  const dayOfWeek = dayItem.getDay();
                  const isSunday = dayOfWeek === 0;
                  const isCurrentMonth = isSameMonth(dayItem, currentDate);
                  const isTodayDate = isToday(dayItem);

                  return (
                    <View key={index} style={styles.calendarDayContainer}>
                      <View
                        style={[
                          styles.calendarDay,
                          isTodayDate && styles.todayCircle,
                        ]}
                      >
                        <Text
                          style={[
                            styles.calendarDayText,
                            !isCurrentMonth && styles.otherMonthText,
                            isSunday && isCurrentMonth && styles.sundayText,
                            isTodayDate && styles.todayText,
                          ]}
                        >
                          {format(dayItem, "d")}
                        </Text>
                      </View>
                    </View>
                  );
                });
              })()}
            </View>
          </Card.Content>
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 5,
    elevation: 4,
  },
  monthButton: {
    padding: 8,
  },
  monthText: {
    fontSize: 20,
    fontWeight: "bold",
  },
  scrollView: {
    flex: 1,
    marginBottom: 50,
  },
  summaryContainer: {
    flexDirection: "column",
    justifyContent: "space-between",
    padding: 16,
    gap: 8,
  },
  summaryCard: {
    flex: 1,
    elevation: 4,
    borderRadius: 16,
  },
  summaryLabel: {
    fontSize: 11,
    color: "rgba(255, 255, 255, 0.8)",
    marginBottom: 6,
    textTransform: "uppercase",
    fontWeight: "600",
    letterSpacing: 0.5,
  },
  summaryValue: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#FFF",
  },
  chartCard: {
    margin: 16,
    elevation: 4,
    borderRadius: 16,
  },
  chartTitle: {
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 16,
  },
  chartContainer: {
    alignItems: "center",
    paddingVertical: 10,
  },
  barTopLabel: {
    color: "#FFF",
    fontSize: 10,
    marginBottom: 4,
  },
  centerLabel: {
    alignItems: "center",
  },
  centerLabelTitle: {
    fontSize: 12,
    color: "#888",
  },
  centerLabelValue: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#FFF",
  },
  legend: {
    marginTop: 24,
    width: "100%",
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  legendColor: {
    width: 16,
    height: 16,
    borderRadius: 8,
    marginRight: 8,
  },
  legendText: {
    fontSize: 14,
    color: "#FFF",
  },
  emptyChart: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 64,
  },
  emptyChartText: {
    fontSize: 16,
    color: "#666",
    marginTop: 16,
  },
  exportButton: {
    margin: 16,
    borderRadius: 8,
  },
  exportButtonContent: {
    paddingVertical: 8,
  },
  savingsCard: {
    margin: 16,
    marginBottom: 0,
    elevation: 4,
    borderRadius: 16,
    borderTopColor: "#F59E0B",
    borderTopWidth: 4,
  },
  savingsHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 8,
  },
  savingsTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#F59E0B",
  },
  savingsSubtitle: {
    fontSize: 14,
    color: "#ffffff",
    marginBottom: 16,
  },
  percentageContainer: {
    marginBottom: 16,
  },
  percentageButtons: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  percentageChip: {
    paddingHorizontal: 0,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: "#2A2A2A",
    borderWidth: 1,
    borderColor: "#444",
    alignItems: "center",
    minWidth: 60,
  },
  percentageChipActive: {
    backgroundColor: "#F59E0B",
    borderColor: "#F59E0B",
  },
  percentageChipText: {
    color: "#c6c6c6",
    fontSize: 14,
    fontWeight: "600",
  },
  percentageChipAmount: {
    color: "#a0a0a0",
    fontSize: 11,
    marginTop: 2,
  },
  percentageChipTextActive: {
    color: "#000",
  },
  saveSavingsButton: {
    marginTop: 12,
    borderRadius: 8,
  },
  savingsProgressContainer: {
    marginTop: 8,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: "#333",
  },
  savingsInfoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  savingsInfoLabel: {
    fontSize: 14,
    color: "#888",
  },
  savingsInfoBorderBottom: {
    fontSize: 14,
    fontWeight: "bold",
    textAlign: "right",
    color: "#FFF",
    borderTopWidth: 2,
    borderBottomWidth: 2,
    borderBottomColor: "#333",
    borderTopColor: "#333",
  },
  savingsInfoValue: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#FFF",
  },
  progressBarContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginVertical: 12,
  },
  progressBarBackground: {
    flex: 1,
    height: 12,
    backgroundColor: "#333",
    borderRadius: 6,
    overflow: "hidden",
  },
  progressBarFill: {
    height: "100%",
    borderRadius: 6,
  },
  progressText: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#FFF",
    width: 45,
  },
  savingsStatus: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 8,
    padding: 12,
    backgroundColor: "#1A1A1A",
    borderRadius: 8,
  },
  savingsStatusText: {
    fontSize: 13,
    flex: 1,
  },
  noGoalContainer: {
    padding: 20,
    alignItems: "center",
  },
  noGoalText: {
    fontSize: 14,
    color: "#666",
    textAlign: "center",
  },
  calendarCard: {
    margin: 16,
    elevation: 4,
    borderRadius: 16,
  },
  calendarTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#FFF",
    textAlign: "center",
    marginBottom: 16,
  },
  weekHeader: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginBottom: 8,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#333",
  },
  weekHeaderText: {
    flex: 1,
    textAlign: "center",
    fontSize: 12,
    fontWeight: "600",
    color: "#888",
  },
  calendarGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  calendarDayContainer: {
    width: "14.28%",
    aspectRatio: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 2,
  },
  calendarDay: {
    width: 32,
    height: 32,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 16,
  },
  calendarDayText: {
    fontSize: 14,
    color: "#FFF",
  },
  otherMonthText: {
    color: "#444",
  },
  sundayText: {
    color: "#EF4444",
  },
  todayCircle: {
    backgroundColor: "#6366F1",
  },
  todayText: {
    color: "#FFF",
    fontWeight: "bold",
  },
});
