import React from "react";
import { View, Text, StyleSheet } from "react-native";

interface StatCardProps {
  value: number;
  label: string;
  color?: string;
}

export default function StatCard({ value, label, color = "#333" }: StatCardProps) {
  return (
    <View style={styles.statItem}>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  statItem: {
    alignItems: "center",
  },
  statValue: {
    fontSize: 28,
    fontWeight: "bold",
  },
  statLabel: {
    fontSize: 14,
    color: "gray",
    marginTop: 4,
  },
});
