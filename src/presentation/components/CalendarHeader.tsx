import React from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";

interface CalendarHeaderProps {
  title: string;
  onPrev: () => void;
  onNext: () => void;
  onToday?: () => void;
}

export default function CalendarHeader({ title, onPrev, onNext, onToday }: CalendarHeaderProps) {
  return (
    <View style={styles.monthHeader}>
      <View style={styles.navRow}>
        <TouchableOpacity onPress={onPrev} style={styles.arrowBtn} activeOpacity={0.7}>
          <Ionicons name="chevron-back-outline" size={18} color="#007bff" />
        </TouchableOpacity>
        <Text style={styles.monthText}>{title}</Text>
        <TouchableOpacity onPress={onNext} style={styles.arrowBtn} activeOpacity={0.7}>
          <Ionicons name="chevron-forward-outline" size={18} color="#007bff" />
        </TouchableOpacity>
      </View>

      {onToday && (
        <TouchableOpacity onPress={onToday} style={styles.todayBtn} activeOpacity={0.6}>
          <Text style={styles.todayText}>Hôm nay</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  monthHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    marginBottom: 16,
    backgroundColor: "transparent",
    paddingVertical: 4,
  },
  navRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  arrowBtn: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  monthText: { 
    fontSize: 17, 
    fontWeight: "700", 
    color: "#1a202c",
    textTransform: 'capitalize'
  },
  todayBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#007bff',
    backgroundColor: '#007bff10',
  },
  todayText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#007bff",
  },
});
