import type { Types } from "mongoose";
import { RawSignalModel, type RawSignal, type RawSignalDocument } from "../models/rawSignal.model";

export interface RawSignalView extends RawSignal {
  id: string;
}

export interface RawSignalWriteResult {
  id: string;
  incidentId?: string;
}

export class SignalRepository {
  async create(rawSignal: RawSignal): Promise<RawSignalWriteResult> {
    if (rawSignal.queueJobId) {
      const document = await RawSignalModel.findOneAndUpdate(
        { queueJobId: rawSignal.queueJobId },
        { $setOnInsert: rawSignal },
        { new: true, upsert: true, setDefaultsOnInsert: true }
      ).exec();

      if (!document) {
        throw new Error("Unable to upsert raw signal");
      }

      return {
        id: (document._id as Types.ObjectId).toString(),
        incidentId: document.incidentId
      };
    }

    const document: RawSignalDocument = await RawSignalModel.create(rawSignal);
    return {
      id: (document._id as Types.ObjectId).toString(),
      incidentId: document.incidentId
    };
  }

  async linkToIncident(rawSignalId: string, incidentId: string): Promise<void> {
    await RawSignalModel.updateOne({ _id: rawSignalId }, { $set: { incidentId } }).exec();
  }

  async findByIncidentId(incidentId: string): Promise<RawSignalView[]> {
    const documents = await RawSignalModel.find({ incidentId }).sort({ timestamp: -1 }).lean().exec();

    return documents.map((document) => ({
      id: (document._id as Types.ObjectId).toString(),
      incidentId: document.incidentId,
      componentId: document.componentId,
      componentType: document.componentType,
      severity: document.severity,
      message: document.message,
      payload: document.payload,
      timestamp: document.timestamp,
      receivedAt: document.receivedAt
    }));
  }
}
