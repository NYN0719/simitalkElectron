<template>
    <div class="calendar-picker">
        <!-- 月份年份导航 -->
        <div class="calendar-header">
            <div class="nav-button" @click="prevYear">
                <span>‹</span>
            </div>
            <div class="year-display">{{ currentYear }}</div>
            <div class="nav-button" @click="nextYear">
                <span>›</span>
            </div>
            
            <div class="nav-button" @click="prevMonth">
                <span>‹</span>
            </div>
            <div class="month-display">{{ String(currentMonth).padStart(2, '0') }}</div>
            <div class="nav-button" @click="nextMonth">
                <span>›</span>
            </div>
        </div>
        
        <!-- 日历网格 -->
        <div class="calendar-grid">
            <!-- 星期标题 -->
            <div 
                v-for="day in weekDays" 
                :key="day" 
                class="week-day"
            >
                {{ day }}
            </div>
            
            <!-- 日期 -->
            <div
                v-for="(date,index) in calendarDates"
                :key="`${date.key}-${index}`"
                class="calendar-date"
                :class="{
                    'other-month': !date.isCurrentMonth,
                    'highlighted': isHighlighted(date),
                    'today': isToday(date)
                }"
                @click="handleDateClick(date)"
            >
                {{ date.day }}
            </div>
        </div>
    </div>
</template>

<script setup>
import { ref, computed } from 'vue';

const props = defineProps({
    // 高亮日期列表，格式：['2026-01-05', '2026-01-06', '2026-01-07']
    highlightedDates: {
        type: Array,
        default: () => []
    }
});

const emit = defineEmits(['dateClick']);

const currentYear = ref(new Date().getFullYear());
const currentMonth = ref(new Date().getMonth() + 1);

const weekDays = ['日', '一', '二', '三', '四', '五', '六'];

// 计算日历日期
const calendarDates = computed(() => {
    const dates = [];
    const year = currentYear.value;
    const month = currentMonth.value;
    
    // 当月第一天
    const firstDay = new Date(year, month - 1, 1);
    // 当月最后一天
    const lastDay = new Date(year, month, 0);
    
    // 获取第一天是星期几 (0-6, 0是星期天)
    const firstDayOfWeek = firstDay.getDay();
    
    // 上个月需要显示的天数
    const prevMonthDays = firstDayOfWeek;
    
    // 上个月的最后一天
    const prevMonthLastDay = new Date(year, month - 1, 0).getDate();
    
    // 添加上个月的日期
    for (let i = prevMonthDays - 1; i >= 0; i--) {
        const day = prevMonthLastDay - i;
        const prevMonth = month === 1 ? 12 : month - 1;
        const prevYear = month === 1 ? year - 1 : year;
        dates.push({
            day,
            isCurrentMonth: false,
            year: prevYear,
            month: prevMonth,
            key: `${prevYear}-${prevMonth}-${day}`
        });
    }
    
    // 添加当月的日期
    for (let day = 1; day <= lastDay.getDate(); day++) {
        dates.push({
            day,
            isCurrentMonth: true,
            year,
            month,
            key: `${year}-${month}-${day}`
        });
    }
    
    // 添加下个月的日期，补足6行
    const remainingDays = 42 - dates.length; // 6行 × 7列 = 42个格子
    for (let day = 1; day <= remainingDays; day++) {
        const nextMonth = month === 12 ? 1 : month + 1;
        const nextYear = month === 12 ? year + 1 : year;
        dates.push({
            day,
            isCurrentMonth: false,
            year: nextYear,
            month: nextMonth,
            key: `${nextYear}-${nextMonth}-${day}`
        });
    }
    
    return dates;
});

// 判断是否为高亮日期
const isHighlighted = (date) => {
    if (!date.isCurrentMonth) return false;
    const dateStr = `${date.year}-${String(date.month).padStart(2, '0')}-${String(date.day).padStart(2, '0')}`;
    return props.highlightedDates.includes(dateStr);
};

// 判断是否为今天
const isToday = (date) => {
    const today = new Date();
    return date.year === today.getFullYear() &&
           date.month === today.getMonth() + 1 &&
           date.day === today.getDate();
};

// 上一年
const prevYear = () => {
    currentYear.value--;
};

// 下一年
const nextYear = () => {
    currentYear.value++;
};

// 上一月
const prevMonth = () => {
    if (currentMonth.value === 1) {
        currentMonth.value = 12;
        currentYear.value--;
    } else {
        currentMonth.value--;
    }
};

// 下一月
const nextMonth = () => {
    if (currentMonth.value === 12) {
        currentMonth.value = 1;
        currentYear.value++;
    } else {
        currentMonth.value++;
    }
};

// 处理日期点击
const handleDateClick = (date) => {
    if (date.isCurrentMonth) {
        const dateStr = `${date.year}-${String(date.month).padStart(2, '0')}-${String(date.day).padStart(2, '0')}`;
        emit('dateClick', {
            date: dateStr,
            year: date.year,
            month: date.month,
            day: date.day
        });
    }
};
</script>

<style scoped lang="less">
.calendar-picker {
    width: 250px;
    background: #ffffff;
    border-radius: 12px;
    padding: 10px;
    
    .calendar-header {
        display: flex;
        align-items: center;
        justify-content: center;
        margin-bottom: 20px;
        gap: 8px;
        
        .nav-button {
            width: 24px;
            height: 24px;
            display: flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            user-select: none;
            font-size: 18px;
            color: #333;
            transition: background-color 0.2s;
            border-radius: 4px;
            
            &:hover {
                background-color: #f5f5f5;
            }
            
            span {
                line-height: 1;
            }
        }
        
        .year-display,
        .month-display {
            font-size: 16px;
            font-weight: 500;
            color: #333;
            min-width: 48px;
            text-align: center;
        }
    }
    
    .calendar-grid {
        display: grid;
        grid-template-columns: repeat(7, 1fr);
        gap: 4px;
        
        .week-day {
            height: 32px;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 12px;
            color: #999;
            font-weight: 400;
        }
        
        .calendar-date {
            height: 30px;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 14px;
            color: #333;
            cursor: pointer;
            border-radius: 6px;
            transition: all 0.2s;
            user-select: none;
            
            &.other-month {
                color: #ccc;
            }
            
            &:hover:not(.other-month) {
                background-color: #f5f5f5;
            }
            
            &.highlighted {
                background-color: #333;
                color: #fff;
                font-weight: 500;
                
                &:hover {
                    background-color: #555;
                }
            }
            
            &.today {
                position: relative;
                
                &::after {
                    content: '';
                    position: absolute;
                    bottom: 4px;
                    left: 50%;
                    transform: translateX(-50%);
                    width: 4px;
                    height: 4px;
                    border-radius: 50%;
                    background-color: #3988FF;
                }
                
                &.highlighted::after {
                    background-color: #fff;
                }
            }
        }
    }
}
</style>
