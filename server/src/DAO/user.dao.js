import userModel from "../models/user.model.js";

export default {
  findByEmail: (email) => userModel.findOne({ email }),
  findById: (id, options = {}) => userModel.findById(id, null, options),
  create: (data) => userModel.create(data),
  updateById: (id, update, options = {}) =>
    userModel.findByIdAndUpdate(id, update, { new: true, runValidators: true, ...options }),
};
