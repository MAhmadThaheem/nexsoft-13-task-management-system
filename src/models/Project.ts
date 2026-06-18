import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";

export interface IProject extends Document {
  name: string;
  description: string;
  owner: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const ProjectSchema = new Schema<IProject>(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, default: "", trim: true },
    owner: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

const Project: Model<IProject> =
  mongoose.models.Project ??
  mongoose.model<IProject>("Project", ProjectSchema);

export default Project;
