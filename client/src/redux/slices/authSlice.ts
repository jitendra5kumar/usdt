import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { tokenStorage } from "@/services/api";

export interface UserProfile {
  _id: string;
  uid: string;
  username: string;
  mobileNumber: string;
  role: "user" | "admin";
  isVerified: boolean;
  isVip: boolean;
  isBlocked?: boolean;
  inviteCode: string;
  tcoinBalance: number;
  usdtBalance: number;
  totalEarnings: number;
  totalCommission: number;
  needWithdrawAmount?: number;
  newbieBonusClaimed: boolean;
  starterTasks?: {
    setPin: boolean;
    addSupport: boolean;
    joinBot: boolean;
  };
  createdAt: string;
}

interface AuthState {
  user: UserProfile | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  isInitialized: boolean;
  todayProfit: number;
}

const initialState: AuthState = {
  user: null,
  accessToken: null,
  isAuthenticated: false,
  isInitialized: false,
  todayProfit: 0,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setCredentials: (
      state,
      action: PayloadAction<{
        user: UserProfile;
        accessToken?: string | null;
        todayProfit?: number;
      }>
    ) => {
      state.user = action.payload.user;
      if (action.payload.accessToken !== undefined) {
        state.accessToken = action.payload.accessToken;
        tokenStorage.set(action.payload.accessToken);
      }
      if (action.payload.todayProfit !== undefined) {
        state.todayProfit = action.payload.todayProfit;
      }
      state.isAuthenticated = true;
      state.isInitialized = true;
    },
    updateUserState: (state, action: PayloadAction<Partial<UserProfile>>) => {
      if (state.user) {
        state.user = { ...state.user, ...action.payload };
      }
    },
    setInitialized: (state, action: PayloadAction<boolean>) => {
      state.isInitialized = action.payload;
    },
    clearCredentials: (state) => {
      state.user = null;
      state.accessToken = null;
      state.isAuthenticated = false;
      state.isInitialized = true;
      state.todayProfit = 0;
      tokenStorage.set(null);
    },
  },
});

export const {
  setCredentials,
  updateUserState,
  setInitialized,
  clearCredentials,
} = authSlice.actions;

export default authSlice.reducer;
