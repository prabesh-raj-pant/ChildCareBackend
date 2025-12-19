import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
    firstName: { type: String, required: true },
    middleName: { type: String },
    lastName: { type: String, required: true },
    age: { type: Number, required: true },
    phoneNumber: { type: Number ,required:true,unique:true},
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true }, 
    role: { type: String, enum: ['Parent', 'Caretaker'], default: 'Parent' }
}, { timestamps: true });

const User = mongoose.model("User", userSchema);

export default User;