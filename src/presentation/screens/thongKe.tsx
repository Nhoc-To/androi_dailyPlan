import React, { useMemo, useState } from "react";
import { View, Text, StyleSheet, ScrollView, Dimensions, TouchableOpacity } from "react-native";
import { useTasks } from "../controllers/TaskContext";
import { PieChart, BarChart } from "react-native-chart-kit";
import { parseISO } from "date-fns";
import StatCard from "../components/StatCard";

const screenWidth = Dimensions.get("window").width;

export default function ThongKe() {
  const { tasks } = useTasks();
  const [filterMode, setFilterMode] = useState<"all" | "year">("all");
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

  const { total, done, notDone, categoryData, monthlyVolume, monthlyDone } = useMemo(() => {
    let filteredTasks = tasks;
    
    // Nếu chọn Năm, tiến hành bóc lọc các Task có StartDate thuộc năm nay
    if (filterMode === "year") {
      filteredTasks = tasks.filter(t => {
        if (!t.startDate) return false;
        try {
          return parseISO(t.startDate).getFullYear() === selectedYear;
        } catch {
          return false;
        }
      });
    }

    let doneCount = 0;
    let notDoneCount = 0;
    const catMap: Record<string, number> = {};
    const monthlyVolumeArray = Array(12).fill(0);
    const monthlyDoneArray = Array(12).fill(0);

    filteredTasks.forEach(t => {
      // Đếm theo Tháng
      if (filterMode === "year" && t.startDate) {
         try {
            const month = parseISO(t.startDate).getMonth(); // từ 0 đến 11
            monthlyVolumeArray[month]++;
            if (t.isDone) {
               monthlyDoneArray[month]++;
            }
         } catch {}
      }

      if (t.isDone) {
         doneCount++;
      } else {
         notDoneCount++;
      }
      
      // Đếm theo Danh mục
      const cat = t.category || "Khác";
      catMap[cat] = (catMap[cat] || 0) + 1;
    });

    const categoryColors: Record<string, string> = {
      "Học tập": "#ff5252",
      "Công việc": "#448aff",
      "Giải trí": "#69f0ae",
      "Cá nhân": "#ffd740",
      "Khác": "#b388ff"
    };

    const categoryDataMap = Object.keys(catMap).map((key) => {
      const color = categoryColors[key] || "#cbd5e0";
      return {
        name: key,
        tasks: catMap[key],
        color: color,
        legendFontColor: "#4a5568",
        legendFontSize: 12
      };
    });

    return { 
      total: filteredTasks.length, 
      done: doneCount, 
      notDone: notDoneCount, 
      categoryData: categoryDataMap, 
      monthlyVolume: monthlyVolumeArray,
      monthlyDone: monthlyDoneArray 
    };
  }, [tasks, filterMode, selectedYear]);

  const pieData = [
    { name: "Đã xong", population: done, color: "#007bff", legendFontColor: "#4a5568", legendFontSize: 12 },
    { name: "Chưa xong", population: notDone, color: "#e2e8f0", legendFontColor: "#4a5568", legendFontSize: 12 },
  ];

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <Text style={styles.title}>Thống kê công việc</Text>

      {/* Tabs Chọn Thời Gian */}
      <View style={styles.tabContainer}>
        <TouchableOpacity 
           style={[styles.tabBtn, filterMode === "all" && styles.tabBtnActive]}
           onPress={() => setFilterMode("all")}
        >
          <Text style={[styles.tabText, filterMode === "all" && styles.tabTextActive]}>Toàn bộ</Text>
        </TouchableOpacity>
        <TouchableOpacity 
           style={[styles.tabBtn, filterMode === "year" && styles.tabBtnActive]}
           onPress={() => setFilterMode("year")}
        >
          <Text style={[styles.tabText, filterMode === "year" && styles.tabTextActive]}>Theo Năm</Text>
        </TouchableOpacity>
      </View>

      {/* Nút Chuyển Năm */}
      {filterMode === "year" && (
        <View style={styles.yearSelector}>
          <TouchableOpacity onPress={() => setSelectedYear(y => y - 1)} style={styles.yearBtn}>
            <Text style={styles.yearBtnText}>{"<"}</Text>
          </TouchableOpacity>
          <Text style={styles.yearText}>{selectedYear}</Text>
          <TouchableOpacity onPress={() => setSelectedYear(y => y + 1)} style={styles.yearBtn}>
            <Text style={styles.yearBtnText}>{">"}</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Tóm tắt Cố Định */}
      <View style={styles.summaryBox}>
        <StatCard value={total} label="Tổng cộng" color="#1a202c" />
        <StatCard value={done} label="Đã xong" color="#007bff" />
        <StatCard value={notDone} label="Chưa xong" color="#ef4444" />
      </View>

      {total > 0 ? (
        <>
          {/* Biểu Đồ Cột Theo Năm - Tổng công việc */}
          {filterMode === "year" && (
            <>
              <Text style={styles.chartTitle}>Khối lượng tác vụ (12 Tháng)</Text>
              <View style={[styles.chartContainer, { paddingHorizontal: 5, paddingTop: 20 }]}>
                <BarChart
                  data={{
                    labels: ["T1", "T2", "T3", "T4", "T5", "T6", "T7", "T8", "T9", "T10", "T11", "T12"],
                    datasets: [{ data: monthlyVolume }]
                  }}
                  width={screenWidth - 50}
                  height={220}
                  yAxisLabel=""
                  yAxisSuffix=""
                  fromZero={true}
                  showValuesOnTopOfBars={true}
                  chartConfig={{
                    backgroundColor: "#fff",
                    backgroundGradientFrom: "#fff",
                    backgroundGradientTo: "#fff",
                    fillShadowGradientFrom: "#007bff",
                    fillShadowGradientFromOpacity: 0.85,
                    fillShadowGradientTo: "#007bff",
                    fillShadowGradientToOpacity: 0.85,
                    decimalPlaces: 0,
                    color: (opacity = 1) => `rgba(0, 123, 255, ${opacity})`,
                    labelColor: (opacity = 1) => `#718096`,
                    barPercentage: 0.45,
                    propsForBackgroundLines: {
                      stroke: "#edf2f7",
                      strokeDasharray: "3 3",
                    },
                    propsForLabels: {
                      fontSize: 11,
                      fontWeight: '600',
                    }
                  }}
                  style={{ borderRadius: 12, marginLeft: -10 }}
                />
              </View>

              {/* Progress-bar list for monthly completion rate (%) */}
              <Text style={styles.chartTitle}>Tỷ lệ hoàn thành 12 tháng (%)</Text>
              <View style={styles.performanceContainer}>
                {monthlyVolume.map((vol, monthIdx) => {
                  const doneCount = monthlyDone[monthIdx];
                  const rate = vol > 0 ? Math.round((doneCount / vol) * 100) : 0;
                  
                  // Color code: green (>80%), orange (>50%), red (<50%)
                  const rateColor = rate >= 80 ? '#10b981' : (rate >= 50 ? '#f59e0b' : '#ef4444');
                  
                  return (
                    <View key={monthIdx} style={styles.performanceRow}>
                      <Text style={styles.monthLabel}>Tháng {monthIdx + 1}</Text>
                      <View style={styles.progressBarBg}>
                        <View style={[styles.progressBarFill, { width: `${rate}%`, backgroundColor: rateColor }]} />
                      </View>
                      <Text style={[styles.rateLabel, { color: rateColor }]}>{rate}% ({doneCount}/{vol})</Text>
                    </View>
                  );
                })}
              </View>
            </>
          )}

          <Text style={styles.chartTitle}>Tỉ lệ hoàn thành</Text>
          <View style={styles.chartContainer}>
            <PieChart
              data={pieData}
              width={screenWidth - 40}
              height={200}
              chartConfig={{ color: (opacity = 1) => `rgba(0, 0, 0, ${opacity})` }}
              accessor={"population"}
              backgroundColor={"transparent"}
              paddingLeft={"5"}
              center={[10, 0]}
              absolute
            />
          </View>

          <Text style={styles.chartTitle}>Theo danh mục</Text>
          <View style={styles.chartContainer}>
            <PieChart
              data={categoryData}
              width={screenWidth - 40}
              height={200}
              chartConfig={{ color: (opacity = 1) => `rgba(0, 0, 0, ${opacity})` }}
              accessor={"tasks"}
              backgroundColor={"transparent"}
              paddingLeft={"5"}
              center={[10, 0]}
              absolute
            />
          </View>
        </>
      ) : (
        <View style={styles.emptyBox}>
          <Text style={{ color: "#888", fontStyle: "italic", textAlign: "center" }}>
            Bạn chưa lập tác vụ nào cho khoảng thời gian này để có thể thống kê.
          </Text>
        </View>
      )}
      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f9f9f9",
    padding: 20,
    paddingTop: 45,
  },
  title: {
    fontSize: 22,
    fontWeight: "bold",
    marginBottom: 20,
    color: "#333",
  },
  tabContainer: {
    flexDirection: "row",
    backgroundColor: "#eee",
    borderRadius: 8,
    padding: 4,
    marginBottom: 20,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 10,
    alignItems: "center",
    borderRadius: 6,
  },
  tabBtnActive: {
    backgroundColor: "#fff",
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  tabText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#888",
  },
  tabTextActive: {
    color: "#333",
  },
  summaryBox: {
    flexDirection: "row",
    justifyContent: "space-around",
    backgroundColor: "#fff",
    paddingVertical: 20,
    borderRadius: 12,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
    marginBottom: 30,
  },
  chartTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 15,
    color: "#444",
  },
  chartContainer: {
    backgroundColor: "#fff",
    borderRadius: 12,
    paddingVertical: 15,
    alignItems: "center",
    marginBottom: 30,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  emptyBox: {
    backgroundColor: "#fff",
    padding: 30,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 20,
  },
  yearSelector: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
    marginTop: -5,
  },
  yearBtn: {
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  yearBtnText: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#007bff",
  },
  yearText: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
    marginHorizontal: 15,
  },
  // Performance Progress bars styles
  performanceContainer: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    marginBottom: 30,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  performanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    justifyContent: 'space-between',
  },
  monthLabel: {
    width: 65,
    fontSize: 13,
    color: '#4a5568',
    fontWeight: '600',
  },
  progressBarBg: {
    flex: 1,
    height: 8,
    backgroundColor: '#edf2f7',
    borderRadius: 4,
    marginHorizontal: 10,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  rateLabel: {
    width: 75,
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'right',
  },
});
