import React, { useEffect, useState } from "react";
import { Calendar, LocaleConfig } from "react-native-calendars";
import {
  ActivityIndicator,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import {
  UserDTO,
  UpdateCalorieProfileDTO,
  GenderDTO,
  ActivityLevelDTO,
  WeightGoalDTO,
} from "../../shared/api/g";

LocaleConfig.locales["ru"] = {
  monthNames: [
    "Январь", "Февраль", "Март", "Апрель",
    "Май", "Июнь", "Июль", "Август",
    "Сентябрь", "Октябрь", "Ноябрь", "Декабрь",
  ],
  monthNamesShort: [
    "Янв.", "Фев.", "Мар.", "Апр.",
    "Май", "Июн.", "Июл.", "Авг.",
    "Сен.", "Окт.", "Ноя.", "Дек.",
  ],
  dayNames: [
    "Воскресенье", "Понедельник", "Вторник", "Среда",
    "Четверг", "Пятница", "Суббота",
  ],
  dayNamesShort: ["Вс", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"],
  today: "Сегодня",
};

LocaleConfig.defaultLocale = "ru";

const formatDateRu = (dateString: string) => {
  if (!dateString) return "";

  const [year, month, day] = dateString.split("-");
  return `${day}.${month}.${year}`;
};

const getTodayString = () => {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

interface Props {
  visible: boolean;
  user: UserDTO | null;

  genders: GenderDTO[];
  activityLevels: ActivityLevelDTO[];
  weightGoals: WeightGoalDTO[];

  onClose: () => void;
  onSave: (dto: UpdateCalorieProfileDTO) => Promise<void>;
}

export function CalorieCalculatorDialog({
  visible,
  user,
  genders,
  activityLevels,
  weightGoals,
  onClose,
  onSave,
}: Props) {
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [birthDate, setBirthDate] = useState("");
  const [height, setHeight] = useState("");
  const [weight, setWeight] = useState("");

  const [genderId, setGenderId] = useState<number | null>(null);
  const [activityLevelId, setActivityLevelId] =
    useState<number | null>(null);
  const [weightGoalId, setWeightGoalId] =
    useState<number | null>(null);
  const [calendarYear, setCalendarYear] = useState(new Date().getFullYear());

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!visible) return;

    setBirthDate(
      user?.birthDate
        ? user.birthDate.toISOString().slice(0, 10)
        : ""
    );
    setCalendarYear(
      user?.birthDate
        ? user.birthDate.getFullYear()
        : new Date().getFullYear()
    );

    setHeight(user?.height != null ? String(user.height) : "");
    setWeight(user?.weight != null ? String(user.weight) : "");

    setGenderId(user?.genderId ?? null);
    setActivityLevelId(user?.activityLevelId ?? null);
    setWeightGoalId(user?.weightGoalId ?? null);

    setError("");
  }, [visible, user]);

  const handleSave = async () => {
    const heightValue = Number(height);
    const weightValue = Number(weight);

    if (
      !birthDate ||
      !height ||
      !weight ||
      genderId == null ||
      activityLevelId == null ||
      weightGoalId == null
    ) {
      setError("Заполните все поля");
      return;
    }

    if (
      !Number.isFinite(heightValue) ||
      heightValue < 100 ||
      heightValue > 250
    ) {
      setError("Введите корректный рост");
      return;
    }

    if (
      !Number.isFinite(weightValue) ||
      weightValue < 30 ||
      weightValue > 300
    ) {
      setError("Введите корректный вес");
      return;
    }

    const date = new Date(`${birthDate}T00:00:00`);

    if (Number.isNaN(date.getTime())) {
      setError("Введите корректную дату рождения");
      return;
    }

    const dto = new UpdateCalorieProfileDTO({
      birthDate: date,
      height: heightValue,
      weight: weightValue,
      genderId,
      activityLevelId,
      weightGoalId,
    });

    try {
      setLoading(true);
      setError("");

      await onSave(dto);

      onClose();
    } catch {
      setError("Не удалось пересчитать калории");
    } finally {
      setLoading(false);
    }
  };

  const renderOptions = (
    items: { id?: number; name?: string }[],
    selectedId: number | null,
    onSelect: (id: number) => void
  ) =>
    items.map((item) => (
      <TouchableOpacity
        key={item.id}
        style={[
          styles.option,
          selectedId === item.id && styles.selectedOption,
        ]}
        onPress={() => item.id != null && onSelect(item.id)}
      >
        <Text style={styles.optionText}>
          {item.name}
        </Text>
      </TouchableOpacity>
    ));

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.modal}>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.content}
          >
            <Text style={styles.title}>Расчёт нормы калорий</Text>

            <Text style={styles.subtitle}>
              Укажите параметры для перерасчёта
            </Text>

            <Text style={styles.label}>Дата рождения</Text>

            <TouchableOpacity
              style={styles.input}
              onPress={() => setShowDatePicker(true)}
              disabled={loading}
            >
              <Text
                style={{
                  color: birthDate ? "#fff" : "#6B7280",
                  fontSize: 15,
                }}
              >
                {birthDate
                  ? formatDateRu(birthDate)
                  : "Выберите дату рождения"}
              </Text>
            </TouchableOpacity>

            <Text style={styles.label}>Рост, см</Text>

            <TextInput
              style={styles.input}
              value={height}
              onChangeText={setHeight}
              keyboardType="numeric"
              placeholder="175"
              placeholderTextColor="#6B7280"
            />

            <Text style={styles.label}>Вес, кг</Text>

            <TextInput
              style={styles.input}
              value={weight}
              onChangeText={setWeight}
              keyboardType="decimal-pad"
              placeholder="70"
              placeholderTextColor="#6B7280"
            />

            <Text style={styles.label}>Пол</Text>

            {renderOptions(genders, genderId, setGenderId)}

            <Text style={styles.label}>Уровень активности</Text>

            {renderOptions(
              activityLevels,
              activityLevelId,
              setActivityLevelId
            )}

            <Text style={styles.label}>Цель изменения веса</Text>

            {renderOptions(
              weightGoals,
              weightGoalId,
              setWeightGoalId
            )}

            {!!error && <Text style={styles.error}>{error}</Text>}

            <TouchableOpacity
              style={styles.saveButton}
              onPress={handleSave}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.saveText}>Сохранить</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.cancelButton}
              onPress={onClose}
              disabled={loading}
            >
              <Text style={styles.cancelText}>Отмена</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>

        {/* Всплывающее окно выбора даты */}
        <Modal
          visible={showDatePicker}
          transparent
          animationType="fade"
          onRequestClose={() => setShowDatePicker(false)}
        >
          <View
            style={{
              flex: 1,
              backgroundColor: "rgba(0,0,0,0.75)",
              justifyContent: "center",
              alignItems: "center",
              padding: 20,
            }}
          >
            <View
              style={{
                width: "100%",
                maxWidth: 400,
                backgroundColor: "#1F2937",
                borderRadius: 16,
                padding: 16,
              }}
            >
              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 12,
                }}
              >
                <Text
                  style={{
                    color: "#fff",
                    fontSize: 18,
                    fontWeight: "600",
                  }}
                >
                  Дата рождения
                </Text>

                <TouchableOpacity
                  onPress={() => setShowDatePicker(false)}
                  hitSlop={10}
                >
                  <Text style={{ color: "#9CA3AF", fontSize: 16 }}>
                    Закрыть
                  </Text>
                </TouchableOpacity>
              </View>

              {/* === Селектор года === */}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={{ marginBottom: 12, maxHeight: 40 }}
                contentContainerStyle={{ paddingRight: 8 }}
              >
                {Array.from(
                  { length: 100 },
                  (_, i) => new Date().getFullYear() - i
                ).map((year) => {
                  const active = calendarYear === year;
                  return (
                    <TouchableOpacity
                      key={year}
                      onPress={() => setCalendarYear(year)}
                      style={{
                        paddingHorizontal: 14,
                        paddingVertical: 8,
                        marginRight: 8,
                        borderRadius: 8,
                        backgroundColor: active ? "#2563EB" : "#374151",
                      }}
                    >
                      <Text
                        style={{
                          color: active ? "#fff" : "#9CA3AF",
                          fontWeight: active ? "600" : "400",
                        }}
                      >
                        {year}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
              {/* === /Селектор года === */}

              <Calendar
                key={calendarYear}
                current={`${calendarYear}-${
                  birthDate ? birthDate.slice(5, 7) : "01"
                }-01`}
                maxDate={getTodayString()}
                markedDates={
                  birthDate
                    ? {
                        [birthDate]: {
                          selected: true,
                          selectedColor: "#2563EB",
                          selectedTextColor: "#FFFFFF",
                        },
                      }
                    : {}
                }
                onDayPress={(day) => {
                  setBirthDate(day.dateString);
                  setCalendarYear(Number(day.dateString.slice(0, 4)));
                  setShowDatePicker(false);
                }}
                theme={{
                  backgroundColor: "#1F2937",
                  calendarBackground: "#1F2937",

                  monthTextColor: "#FFFFFF",
                  textSectionTitleColor: "#9CA3AF",

                  dayTextColor: "#FFFFFF",
                  textDisabledColor: "#4B5563",

                  todayTextColor: "#60A5FA",
                  selectedDayBackgroundColor: "#2563EB",
                  selectedDayTextColor: "#FFFFFF",

                  arrowColor: "#FFFFFF",
                  disabledArrowColor: "#4B5563",

                  dotColor: "#60A5FA",
                  selectedDotColor: "#FFFFFF",

                  textMonthFontWeight: "600",
                  textDayFontSize: 14,
                  textMonthFontSize: 16,
                  textDayHeaderFontSize: 12,
                }}
              />

              <Text
                style={{
                  color: "#9CA3AF",
                  textAlign: "center",
                  marginTop: 12,
                }}
              >
                {birthDate
                  ? `Выбрано: ${formatDateRu(birthDate)}`
                  : "Выберите дату"}
              </Text>
            </View>
          </View>
        </Modal>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.7)",
    justifyContent: "center",
    padding: 16,
  },

  modal: {
    maxHeight: "90%",
    backgroundColor: "#1F2937",
    borderRadius: 16,
  },

  content: {
    padding: 20,
  },

  title: {
    fontSize: 20,
    fontWeight: "600",
    color: "#fff",
    marginBottom: 6,
  },

  subtitle: {
    color: "#9CA3AF",
    fontSize: 13,
    marginBottom: 20,
  },

  label: {
    color: "#9CA3AF",
    fontSize: 13,
    marginBottom: 8,
    marginTop: 12,
  },

  input: {
    backgroundColor: "#374151",
    color: "#fff",
    borderRadius: 8,
    padding: 12,
    fontSize: 15,
  },

  option: {
    backgroundColor: "#374151",
    padding: 12,
    borderRadius: 8,
    marginBottom: 6,
  },

  selectedOption: {
    backgroundColor: "#2563EB",
  },

  optionText: {
    color: "#fff",
    fontSize: 14,
  },

  saveButton: {
    backgroundColor: "#2563EB",
    borderRadius: 8,
    padding: 14,
    alignItems: "center",
    marginTop: 20,
  },

  saveText: {
    color: "#fff",
    fontWeight: "600",
  },

  cancelButton: {
    padding: 12,
    alignItems: "center",
    marginTop: 8,
  },

  cancelText: {
    color: "#9CA3AF",
  },

  error: {
    color: "#F87171",
    marginTop: 12,
  },
});