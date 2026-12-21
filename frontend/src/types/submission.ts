import { User } from "./auth";

export type SubmissionStatus = "PENDING" | "PROCESSING" | "COMPLETED" | "FAILED";

export interface FrameError {
  coach_frame: number;
  student_frame: number;
  max_angle_error: number;
  status: "INCORRECT" | "CORRECT";
}

export interface DeductionStep {
  step: number;
  type: "segment" | "baseline";
  title: string;
  time_start: number;
  time_end: number;
  coach_frames: string;
  student_frames: string;
  worst_joints: string[];
  mean_error_percent: number;
  max_error_percent: number;
  reason: string;
  deduction: number;
  score_before: number;
  score_after: number;
}

export interface SubmissionResponse {
  id: number;
  exercise_id: number;
  student_id: number;
  student_video_url: string;
  coach_video_url?: string;
  fused_video_url?: string;
  pose_preview_angles?: number[];
  /** Báo cáo HTML đầy đủ: danh sách lỗi + khung xương 3D HLV - HV xoay được */
  report_html_url?: string | null;
  result_json?: string | null;
  status: SubmissionStatus;
  score?: number;
  feedback_text?: string;
  error_message?: string;
  task_id?: string;
  created_at: string;
  warping_path?: [number, number][];
  errors?: FrameError[];
  student?: User;
}
