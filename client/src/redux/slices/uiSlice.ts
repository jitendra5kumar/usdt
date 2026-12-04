import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export type TimeFilterPeriod = "Today" | "Yesterday" | "This Week" | "All Time";

interface UiState {
  activeBuyCurrency: "INR" | "USDT";
  statisticsPeriod: TimeFilterPeriod;
}

const initialState: UiState = {
  activeBuyCurrency: "INR",
  statisticsPeriod: "Today",
};

const uiSlice = createSlice({
  name: "ui",
  initialState,
  reducers: {
    setActiveBuyCurrency: (state, action: PayloadAction<"INR" | "USDT">) => {
      state.activeBuyCurrency = action.payload;
    },
    setStatisticsPeriod: (state, action: PayloadAction<TimeFilterPeriod>) => {
      state.statisticsPeriod = action.payload;
    },
  },
});

export const { setActiveBuyCurrency, setStatisticsPeriod } = uiSlice.actions;
export default uiSlice.reducer;
