import { createSlice } from "@reduxjs/toolkit";

const initialState: UIStateType = {
  modal: {
    active: false,
  },
  updateMyBooks: 0,
  hasReviewed: "",
};

const UISlice = createSlice({
  name: "UI",
  initialState,
  reducers: {
    setModal: (state, { payload }: { payload: UIStateType["modal"] }) => {
      state.modal = payload;
    },
    updateMyBooks: (state) => {
      state.updateMyBooks += 1;
    },
    setHasReviewed: (state, { payload }: { payload: string }) => {
      state.hasReviewed = payload;
    },
  },
});
export default UISlice.reducer;
export const { setModal, setHasReviewed, updateMyBooks } = UISlice.actions;
