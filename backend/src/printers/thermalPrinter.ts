export const printThermalBill = async (payload: {
  billNumber: string;
  lines: string[];
}) => {
  return { status: "queued", billNumber: payload.billNumber };
};
