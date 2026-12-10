import Order from "../models/order.model.js";

export default {
  create: (data, session) => Order.create([data], { session }).then((rows) => rows[0]),
  findByRazorpayIdForUser: (userId, razorpayOrderId) =>
    Order.findOne({ userId, razorpayOrderId }),
  verifyAndUpdate: (userId, razorpayOrderId, update) =>
    Order.findOneAndUpdate(
      { userId, razorpayOrderId },
      update,
      { new: true, runValidators: true },
    ),
};
