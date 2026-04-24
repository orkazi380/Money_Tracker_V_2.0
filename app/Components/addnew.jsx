import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import {
  Button,
  SegmentedButtons,
  TextInput,
  useTheme,
} from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from "../../utils/categories";
import {
  addTransaction,
  deleteDescription,
  getSavedDescriptions,
  saveDescription,
} from "../../utils/database";

const { width } = Dimensions.get("window");
const HORIZONTAL_PADDING = 16; // container padding
const BOX_PADDING = 12; // scrollView padding
const CARD_MARGIN = 6;
const CARDS_PER_ROW = 3;
const AVAILABLE_WIDTH = width - HORIZONTAL_PADDING * 2 - BOX_PADDING * 2 - 2; // -2 for border
const CARD_SIZE =
  (AVAILABLE_WIDTH - CARD_MARGIN * (CARDS_PER_ROW - 1)) / CARDS_PER_ROW;

export default function AddScreen() {
  const theme = useTheme();
  const router = useRouter();
  const [type, setType] = useState("expense");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [savedDescriptions, setSavedDescriptions] = useState([]);

  const categories =
    type === "expense" ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;

  // Load saved descriptions on component mount
  useEffect(() => {
    loadSavedDescriptions();
  }, []);

  const loadSavedDescriptions = async () => {
    try {
      const descriptions = await getSavedDescriptions();
      setSavedDescriptions(descriptions);
    } catch (error) {
      console.log("Failed to load saved descriptions:", error);
    }
  };

  const handleDescriptionSelect = (selectedDesc) => {
    setDescription(selectedDesc);
  };

  const handleDescriptionDelete = (item) => {
    Alert.alert(
      "Delete Description",
      `Are you sure you want to delete "${item.description}"?`,
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteDescription(item.id);
              await loadSavedDescriptions();
              // Clear description if it was the one being deleted
              if (description === item.description) {
                setDescription("");
              }
            } catch (error) {
              Alert.alert("Error", "Failed to delete description");
            }
          },
        },
      ],
    );
  };

  const handleSave = async () => {
    if (!amount || !selectedCategory) {
      Alert.alert(
        "Error",
        "Please fill all required fields and select a category",
      );
      return;
    }

    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      Alert.alert("Error", "Please enter a valid amount");
      return;
    }

    setIsLoading(true);

    try {
      await addTransaction({
        type,
        amount: numAmount,
        description,
        category: selectedCategory,
        date: new Date().toISOString(),
      });

      // Save description if provided
      if (description.trim()) {
        await saveDescription(description.trim());
        // Reload saved descriptions to reflect the new/updated one
        await loadSavedDescriptions();
      }

      // Reset form
      setAmount("");
      setDescription("");
      setSelectedCategory("");
      setIsLoading(false);
      router.replace("/")

    } catch (error) {
      setIsLoading(false);
      Alert.alert("Error", "Failed to add transaction");
    }
  };

  const isSaveDisabled = !amount || !selectedCategory;

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: theme.colors.background }]}
    >
      <View style={styles.upperview}>
        <Text style={[styles.title, { color: theme.colors.primary }]}>
          Add Transaction
        </Text>

        <SegmentedButtons
          value={type}
          onValueChange={(value) => {
            setType(value);
            setSelectedCategory(""); // Reset category when switching type
          }}
          buttons={[
            {
              value: "expense",
              label: "Expense",
              icon: "arrow-down",
            },
            {
              value: "income",
              label: "Income",
              icon: "arrow-up",
            },
          ]}
          style={styles.segmentedButtons}
        />

        <TextInput
          label="Amount ($)"
          value={amount}
          onChangeText={setAmount}
          keyboardType="decimal-pad"
          style={styles.input}
          mode="outlined"
          left={<TextInput.Icon icon="currency-usd" />}
        />

        <TextInput
          label="Description (Optional)"
          value={description}
          onChangeText={setDescription}
          style={styles.input}
          mode="outlined"
          multiline
          numberOfLines={3}
          left={<TextInput.Icon icon="text" />}
        />

        {savedDescriptions.length > 0 && (
          <View style={styles.savedDescriptionsContainer}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.savedDescriptionsScroll}
              contentContainerStyle={styles.savedDescriptionsContent}
            >
              {savedDescriptions.map((item) => (
                <TouchableOpacity
                  key={item.id}
                  style={[
                    styles.savedDescriptionChip,
                    {
                      backgroundColor: theme.colors.surface,
                      borderColor:
                        description === item.description
                          ? theme.colors.primary
                          : "transparent",
                    },
                  ]}
                  onPress={() => handleDescriptionSelect(item.description)}
                  onLongPress={() => handleDescriptionDelete(item)}
                  delayLongPress={500}
                >
                  <Text
                    style={{ color: theme.colors.onSurface }}
                    numberOfLines={1}
                  >
                    {item.description}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        <Text style={[styles.sectionTitle, { color: theme.colors.primary }]}>
          Select Category
        </Text>
      </View>

      <View style={styles.categoriesBox}>
        <ScrollView
          style={styles.scrollView}
          showsVerticalScrollIndicator={true}
          nestedScrollEnabled={true}
        >
          <View style={styles.categoriesContainer}>
            {categories.map((category, index) => (
              <TouchableOpacity
                key={category.name}
                onPress={() => setSelectedCategory(category.name)}
                activeOpacity={0.7}
                style={[
                  styles.categoryCard,
                  {
                    backgroundColor: theme.colors.surface,
                    width: CARD_SIZE,
                    height: CARD_SIZE,
                  },
                  (index + 1) % CARDS_PER_ROW === 0 && { marginRight: 0 },
                  selectedCategory === category.name && {
                    borderColor: category.color,
                    borderWidth: 2,
                  },
                ]}
              >
                <View
                  style={[
                    styles.categoryIconContainer,
                    { backgroundColor: category.color + "33" },
                  ]}
                >
                  <MaterialCommunityIcons
                    name={category.icon}
                    size={32}
                    color={category.color}
                  />
                </View>
                <Text style={[styles.categoryName, { color: "#FFF" }]}>
                  {category.name}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
      </View>

      <View style={styles.footer}>
        <Button
          mode="contained"
          onPress={handleSave}
          disabled={isSaveDisabled || isLoading}
          style={styles.saveButton}
          contentStyle={styles.saveButtonContent}
        >
          {isLoading ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            "Save Transaction"
          )}
        </Button>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  keyboardView: {
    flex: 1,
  },
  upperview: {
    paddingHorizontal: 16,
  },
  categoriesBox: {
    flex: 2,
    marginHorizontal: 16,
    marginBottom: 10,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#333",
    backgroundColor: "#1a1a1a",
    overflow: "hidden",
    // i want to increase it's height
    height: 300,
  },
  scrollView: {
    flex: 1,
    padding: 12,
    height: 800,
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 5,
  },
  segmentedButtons: {
    marginBottom: 10,
  },
  input: {
    marginBottom: 5,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 5,
  },
  categoriesContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    paddingBottom: 20,
    justifyContent: "flex-start",
  },
  categoryCard: {
    borderRadius: 16,
    padding: 8,
    alignItems: "center",
    justifyContent: "center",
    elevation: 3,
    marginRight: CARD_MARGIN,
    marginBottom: CARD_MARGIN,
  },
  categoryIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 6,
  },
  categoryName: {
    fontSize: 11,
    fontWeight: "600",
    textAlign: "center",
  },
  footer: {
    paddingHorizontal: 16,
    paddingBottom: 100,
  },
  saveButton: {
    borderRadius: 12,
  },
  saveButtonContent: {
    paddingVertical: 8,
  },
  savedDescriptionsContainer: {
    marginBottom: 16,
  },
  savedDescriptionsScroll: {
    maxHeight: 50,
  },
  savedDescriptionsContent: {
    paddingRight: 16,
  },
  savedDescriptionChip: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginRight: 8,
    borderRadius: 20,
    borderWidth: 1.5,
    maxWidth: 180,
  },
  savedDescriptionText: {
    flex: 1,
    fontSize: 14,
    fontWeight: "500",
  }
});
