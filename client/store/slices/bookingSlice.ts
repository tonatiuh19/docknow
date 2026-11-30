import { createSlice, createAsyncThunk, PayloadAction } from "@reduxjs/toolkit";
import axios from "axios";
import { uploadCdnImages, uploadCdnPdf } from "@/lib/cdnUpload";
import {
  PaymentIntentRequest,
  PaymentIntentResponse,
  ConfirmBookingRequest,
  BookingRequestPayload,
  BookingRequestResponse,
  BookingServiceType,
  BookingQuoteBreakdownResponse,
  DocReviewItemResponse,
  SavedPaymentMethod,
} from "@shared/api";

const apiBaseURL =
  typeof import.meta !== "undefined" && import.meta.env?.VITE_API_URL
    ? import.meta.env.VITE_API_URL
    : "";

interface UserBoat {
  id: number;
  boat_name: string;
  boat_type: string;
  boat_type_id?: number;
  manufacturer?: string;
  model?: string;
  year?: number;
  length_meters: number;
  width_meters: number;
  draft_meters: number;
  home_marina?: string;
  registration_number?: string;
  insurance_provider?: string;
  insurance_policy_number?: string;
  photo_url?: string | null;
}

interface BoatType {
  id: number;
  name: string;
  description?: string;
}

export interface PreCheckoutField {
  id: number;
  field_label: string;
  field_type: "text" | "textarea" | "file" | "multiple_files" | "select";
  is_required: boolean;
  help_text?: string | null;
  options?: string[];
  validation_rules?: string | null;
  file_types_allowed?: string; // CSV of allowed extensions like "pdf,jpg,png"
  max_file_size_mb?: number;
  max_files?: number;
}

interface UploadedFile {
  filename: string;
  path: string;
  original_name: string;
  size?: number;
  upload_id: string; // Unique identifier for the upload
}

interface FileUploadState {
  uploading: boolean;
  progress: number;
  error: string | null;
  files: UploadedFile[];
}

export interface PreCheckoutStep {
  id: number;
  step_name: string;
  title: string;
  description?: string;
  is_required: boolean;
  allow_later?: boolean;
  display_order: number;
  external_validation?: { mode?: string } | null;
  fields?: PreCheckoutField[];
}

export interface PreCheckoutSubmissionPayload {
  stepId: number;
  formData?: Record<string, unknown>;
  uploads?: Array<{
    fieldId: number;
    file_name: string;
    file_path: string;
    file_size: number;
    file_type: string;
  }>;
}

export interface SavedPreCheckoutSubmission {
  id: number;
  stepId: number;
  formData: Record<string, unknown>;
  isCompleted: boolean;
  uploads: Array<{
    fieldId: number;
    file_name: string;
    file_path: string;
    file_size: number;
    file_type: string;
  }>;
}

export function buildPreCheckoutSubmissionsFromState(
  steps: PreCheckoutStep[],
  fileUploads: Record<number, FileUploadState>,
  preCheckoutResponses: Record<number, string | UploadedFile[]>,
  fmmSessionId?: number,
): PreCheckoutSubmissionPayload[] {
  return steps.map((step) => {
    const formData: Record<string, unknown> = {};
    const isFmmStep =
      step.external_validation?.mode === "fmm_concierge" ||
      String(step.title || "")
        .toLowerCase()
        .includes("fmm");

    if (isFmmStep && fmmSessionId) {
      formData.fmm_session_id = fmmSessionId;
    }

    const uploads: PreCheckoutSubmissionPayload["uploads"] = [];

    for (const field of step.fields || []) {
      if (field.field_type === "file" || field.field_type === "multiple_files") {
        const files = fileUploads[field.id]?.files || [];
        for (const file of files) {
          uploads.push({
            fieldId: field.id,
            file_name: file.original_name,
            file_path: file.path,
            file_size: file.size || 0,
            file_type: file.original_name.split(".").pop() || "file",
          });
        }
      } else {
        const response = preCheckoutResponses[field.id];
        if (typeof response === "string" && response.trim()) {
          formData[`field_${field.id}`] = response;
        }
      }
    }

    if (!step.fields?.length) {
      const stepResponse = preCheckoutResponses[step.id];
      if (typeof stepResponse === "string" && stepResponse.trim()) {
        formData.notes = stepResponse;
      }
    }

    return { stepId: step.id, formData, uploads };
  });
}

interface BookingState {
  boats: UserBoat[];
  boatTypes: BoatType[];
  preCheckoutSteps: PreCheckoutStep[];
  selectedBoat: UserBoat | null;
  preCheckoutResponses: Record<number, string | UploadedFile[]>;
  // File upload state per field
  fileUploads: Record<number, FileUploadState>;
  // Payment-related state
  paymentClientSecret: string | null;
  setupIntentClientSecret: string | null;
  paymentMethods: SavedPaymentMethod[];
  defaultPaymentMethodId: string | null;
  bookingId: number | null;
  paymentStatus: "idle" | "processing" | "succeeded" | "failed";
  paymentError: string | null;
  reviewItems: DocReviewItemResponse[];
  reviewItemsLoading: boolean;
  quote: BookingQuoteBreakdownResponse | null;
  quoteLoading: boolean;
  quoteError: string | null;
  isLoading: boolean;
  error: string | null;
}

const initialState: BookingState = {
  boats: [],
  boatTypes: [],
  preCheckoutSteps: [],
  selectedBoat: null,
  preCheckoutResponses: {},
  fileUploads: {},
  paymentClientSecret: null,
  setupIntentClientSecret: null,
  paymentMethods: [],
  defaultPaymentMethodId: null,
  bookingId: null,
  paymentStatus: "idle",
  paymentError: null,
  reviewItems: [],
  reviewItemsLoading: false,
  quote: null,
  quoteLoading: false,
  quoteError: null,
  isLoading: false,
  error: null,
};

// Fetch user boats
export const fetchUserBoats = createAsyncThunk(
  "booking/fetchUserBoats",
  async (_, { rejectWithValue, getState }) => {
    try {
      const token = localStorage.getItem("authToken");
      const { data } = await axios.get(`${apiBaseURL}/api/boats`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return data.boats || [];
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.error || "Failed to load boats",
      );
    }
  },
);

// Fetch boat types
export const fetchBoatTypes = createAsyncThunk(
  "booking/fetchBoatTypes",
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await axios.get(`${apiBaseURL}/api/boats/types`);
      return data.data || [];
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.error || "Failed to load boat types",
      );
    }
  },
);

// Create new boat
export const createBoat = createAsyncThunk(
  "booking/createBoat",
  async (
    boatData: {
      boat_name: string;
      boat_type_id?: number;
      manufacturer?: string;
      model?: string;
      year?: number;
      length_meters: number;
      width_meters: number;
      draft_meters: number;
      home_marina?: string;
      registration_number?: string;
      insurance_provider?: string;
      insurance_policy_number?: string;
      photo_url?: string;
    },
    { rejectWithValue },
  ) => {
    try {
      const token = localStorage.getItem("authToken");
      const { data } = await axios.post(`${apiBaseURL}/api/boats`, boatData, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return data.boat;
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.error || "Failed to create boat",
      );
    }
  },
);

export const updateBoatDimensions = createAsyncThunk(
  "booking/updateBoatDimensions",
  async (
    {
      boatId,
      lengthMeters,
      widthMeters,
      draftMeters,
    }: {
      boatId: number;
      lengthMeters?: number;
      widthMeters?: number;
      draftMeters?: number;
    },
    { rejectWithValue },
  ) => {
    try {
      const token = localStorage.getItem("authToken");
      const { data } = await axios.patch(
        `${apiBaseURL}/api/boats/${boatId}/dimensions`,
        { lengthMeters, widthMeters, draftMeters },
        { headers: { Authorization: `Bearer ${token}` } },
      );
      return data.boat;
    } catch (error: unknown) {
      const err = error as { response?: { data?: { error?: string } } };
      return rejectWithValue(
        err.response?.data?.error || "Failed to update boat dimensions",
      );
    }
  },
);

// Fetch pre-checkout steps for marina
export const fetchPreCheckoutSteps = createAsyncThunk(
  "booking/fetchPreCheckoutSteps",
  async (marinaId: number, { rejectWithValue }) => {
    try {
      const { data } = await axios.get(
        `${apiBaseURL}/api/bookings/pre-checkout-steps?marinaId=${marinaId}`,
      );
      return data.steps || [];
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.error || "Failed to load pre-checkout steps",
      );
    }
  },
);

// Upload file for pre-checkout step
export const uploadPreCheckoutFile = createAsyncThunk(
  "booking/uploadFile",
  async (
    {
      fieldId,
      file,
      field,
    }: {
      fieldId: number;
      file: File;
      field: PreCheckoutField;
    },
    { rejectWithValue },
  ) => {
    try {
      const fileExtension = file.name.split(".").pop()?.toLowerCase();
      const allowedTypes =
        field.file_types_allowed?.toLowerCase().split(",") || [];

      // Validate file type
      if (!allowedTypes.includes(fileExtension || "")) {
        throw new Error(
          `File type .${fileExtension} is not allowed. Allowed types: ${field.file_types_allowed}`,
        );
      }

      // Validate file size (convert MB to bytes)
      const maxSizeBytes = (field.max_file_size_mb || 10) * 1024 * 1024;
      if (file.size > maxSizeBytes) {
        throw new Error(
          `File size (${(file.size / 1024 / 1024).toFixed(1)}MB) exceeds maximum allowed size (${field.max_file_size_mb || 10}MB)`,
        );
      }

      const entityId = `field_${fieldId}_${Date.now()}`;
      let uploadedFile: UploadedFile;

      if (["pdf", "doc", "docx", "txt"].includes(fileExtension || "")) {
        const uploaded = await uploadCdnPdf(file, entityId);
        uploadedFile = {
          filename: uploaded.filename,
          path: uploaded.url,
          original_name: uploaded.original_name || file.name,
          size: uploaded.size || file.size,
          upload_id: `${fieldId}_${Date.now()}`,
        };
      } else if (
        ["jpg", "jpeg", "png", "gif", "webp"].includes(fileExtension || "")
      ) {
        const uploaded = await uploadCdnImages({
          entityId,
          mainImage: field.field_type === "file" ? file : undefined,
          extraImages: field.field_type === "file" ? undefined : [file],
        });
        const image =
          uploaded.mainImage || uploaded.extraImages[0];
        if (!image) throw new Error("No file data returned from upload");
        uploadedFile = {
          filename: image.filename,
          path: image.url,
          original_name: image.original_name || file.name,
          size: image.size || file.size,
          upload_id: `${fieldId}_${Date.now()}`,
        };
      } else {
        throw new Error(`Unsupported file type: ${fileExtension}`);
      }

      return {
        fieldId,
        file: uploadedFile,
      };
    } catch (error: any) {
      console.error("File upload error:", error);
      return rejectWithValue(
        error.message || error.response?.data?.error || "Failed to upload file",
      );
    }
  },
);

// Server-authoritative booking quote (dynamic pricing marinas)
export const fetchBookingQuote = createAsyncThunk(
  "booking/fetchBookingQuote",
  async (
    payload: {
      marinaId: number;
      boatId: number;
      checkIn: string;
      checkOut: string;
      slipId?: number;
      serviceType?: BookingServiceType;
      couponCode?: string;
    },
    { rejectWithValue },
  ) => {
    try {
      const token = localStorage.getItem("authToken");
      const { data } = await axios.post(
        `${apiBaseURL}/api/bookings/quote`,
        payload,
        { headers: { Authorization: `Bearer ${token}` } },
      );
      if (!data.success || !data.breakdown) {
        throw new Error(data.error || "Failed to quote booking");
      }
      return data.breakdown as BookingQuoteBreakdownResponse;
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.error || error.message || "Failed to quote booking",
      );
    }
  },
);

// Create booking request (save card, pending marina approval — web checkout)
export const createBookingRequest = createAsyncThunk(
  "booking/createBookingRequest",
  async (payload: BookingRequestPayload, { rejectWithValue }) => {
    try {
      const token = localStorage.getItem("authToken");
      const { data } = await axios.post<BookingRequestResponse>(
        `${apiBaseURL}/api/bookings/create-booking-request`,
        payload,
        { headers: { Authorization: `Bearer ${token}` } },
      );
      return data;
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.error || "Failed to submit booking request",
      );
    }
  },
);

// Create payment intent
export const createPaymentIntent = createAsyncThunk(
  "booking/createPaymentIntent",
  async (
    paymentData: {
      userId: number;
      marinaId: number;
      boatId: number;
      slipId?: number;
      paymentMethodId?: string;
      checkIn: string;
      checkOut: string;
      couponCode?: string;
      specialRequests?: string;
      serviceType?: BookingServiceType;
    },
    { rejectWithValue },
  ) => {
    try {
      const token = localStorage.getItem("authToken");
      const { data } = await axios.post(
        `${apiBaseURL}/api/bookings/create-payment-intent`,
        paymentData,
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      return data as PaymentIntentResponse;
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.error || "Failed to create payment intent",
      );
    }
  },
);

// Fetch saved payment methods
export const fetchSavedPaymentMethods = createAsyncThunk(
  "booking/fetchSavedPaymentMethods",
  async (_, { rejectWithValue }) => {
    try {
      const token = localStorage.getItem("authToken");
      const { data } = await axios.get(`${apiBaseURL}/api/payments/methods`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return {
        methods: (data.methods || []) as SavedPaymentMethod[],
        defaultPaymentMethodId: (data.defaultPaymentMethodId || null) as
          | string
          | null,
      };
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.error || "Failed to fetch payment methods",
      );
    }
  },
);

// Create setup intent for attaching new card
export const createSetupIntent = createAsyncThunk(
  "booking/createSetupIntent",
  async (_, { rejectWithValue }) => {
    try {
      const token = localStorage.getItem("authToken");
      const { data } = await axios.post(
        `${apiBaseURL}/api/payments/setup-intent`,
        {},
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      return data.clientSecret as string;
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.error || "Failed to create setup intent",
      );
    }
  },
);

export const savePreCheckoutSubmissions = createAsyncThunk(
  "booking/savePreCheckoutSubmissions",
  async (
    {
      bookingId,
      submissions,
      fmmSessionId,
    }: {
      bookingId: number;
      submissions: PreCheckoutSubmissionPayload[];
      fmmSessionId?: number;
    },
    { rejectWithValue },
  ) => {
    try {
      const token = localStorage.getItem("authToken");
      const { data } = await axios.post(
        `${apiBaseURL}/api/bookings/${bookingId}/pre-checkout-submissions`,
        { submissions, fmm_session_id: fmmSessionId },
        { headers: { Authorization: `Bearer ${token}` } },
      );
      return data;
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.error ||
          "Failed to save pre-checkout submissions",
      );
    }
  },
);

export const fetchBookingPreCheckoutSubmissions = createAsyncThunk(
  "booking/fetchBookingPreCheckoutSubmissions",
  async (bookingId: number, { rejectWithValue }) => {
    try {
      const token = localStorage.getItem("authToken");
      const { data } = await axios.get(
        `${apiBaseURL}/api/bookings/${bookingId}/pre-checkout-submissions`,
        { headers: { Authorization: `Bearer ${token}` } },
      );
      return (data.submissions || []) as SavedPreCheckoutSubmission[];
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.error ||
          "Failed to load pre-checkout submissions",
      );
    }
  },
);

export const fetchBookingReviewItems = createAsyncThunk(
  "booking/fetchBookingReviewItems",
  async (bookingId: number, { rejectWithValue }) => {
    try {
      const token = localStorage.getItem("authToken");
      const { data } = await axios.get(
        `${apiBaseURL}/api/bookings/${bookingId}/review-items`,
        { headers: { Authorization: `Bearer ${token}` } },
      );
      return (data.items || []) as DocReviewItemResponse[];
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.error || "Failed to load document review status",
      );
    }
  },
);

// Confirm booking after successful payment
export const confirmBooking = createAsyncThunk(
  "booking/confirmBooking",
  async (confirmData: ConfirmBookingRequest, { rejectWithValue }) => {
    try {
      const token = localStorage.getItem("authToken");
      const { data } = await axios.post(
        `${apiBaseURL}/api/bookings/confirm`,
        confirmData,
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      return data;
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.error || "Failed to confirm booking",
      );
    }
  },
);

// Create booking (deprecated - replaced by payment intent flow)
export const createBooking = createAsyncThunk(
  "booking/createBooking",
  async (
    bookingData: {
      marina_id: number;
      slip_id: number;
      boat_id: number;
      check_in_date: Date;
      check_out_date: Date;
      pre_checkout_responses: Record<number, string>;
    },
    { rejectWithValue },
  ) => {
    try {
      const token = localStorage.getItem("authToken");
      const { data } = await axios.post(
        `${apiBaseURL}/api/bookings/create-payment-intent`,
        bookingData,
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      return data;
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.error || "Failed to create booking",
      );
    }
  },
);

const bookingSlice = createSlice({
  name: "booking",
  initialState,
  reducers: {
    setSelectedBoat: (state, action: PayloadAction<UserBoat | null>) => {
      state.selectedBoat = action.payload;
    },
    setPreCheckoutResponse: (
      state,
      action: PayloadAction<{
        stepId: number;
        response: string | UploadedFile[];
      }>,
    ) => {
      state.preCheckoutResponses[action.payload.stepId] =
        action.payload.response;
    },
    // Initialize file upload state for a field
    initFileUpload: (state, action: PayloadAction<{ fieldId: number }>) => {
      if (state.fileUploads[action.payload.fieldId]) return;
      state.fileUploads[action.payload.fieldId] = {
        uploading: false,
        progress: 0,
        error: null,
        files: [],
      };
    },
    // Set upload progress
    setUploadProgress: (
      state,
      action: PayloadAction<{ fieldId: number; progress: number }>,
    ) => {
      if (state.fileUploads[action.payload.fieldId]) {
        state.fileUploads[action.payload.fieldId].progress =
          action.payload.progress;
      }
    },
    // Remove uploaded file
    removeUploadedFile: (
      state,
      action: PayloadAction<{ fieldId: number; uploadId: string }>,
    ) => {
      const upload = state.fileUploads[action.payload.fieldId];
      if (upload) {
        upload.files = upload.files.filter(
          (file) => file.upload_id !== action.payload.uploadId,
        );
        // Update preCheckoutResponses
        state.preCheckoutResponses[action.payload.fieldId] = upload.files;
      }
    },
    // Clear file uploads for a field
    clearFileUploads: (state, action: PayloadAction<{ fieldId: number }>) => {
      if (state.fileUploads[action.payload.fieldId]) {
        state.fileUploads[action.payload.fieldId] = {
          uploading: false,
          progress: 0,
          error: null,
          files: [],
        };
        delete state.preCheckoutResponses[action.payload.fieldId];
      }
    },
    setPaymentStatus: (
      state,
      action: PayloadAction<"idle" | "processing" | "succeeded" | "failed">,
    ) => {
      state.paymentStatus = action.payload;
      if (action.payload !== "failed") {
        state.paymentError = null;
      }
    },
    setPaymentError: (state, action: PayloadAction<string>) => {
      // Never overwrite a completed success with a late/stale error.
      if (state.paymentStatus === "succeeded") return;
      state.paymentError = action.payload;
      state.paymentStatus = "failed";
    },
    clearBookingState: (state) => {
      state.selectedBoat = null;
      state.preCheckoutResponses = {};
      state.fileUploads = {};
      state.paymentClientSecret = null;
      state.setupIntentClientSecret = null;
      state.paymentMethods = [];
      state.defaultPaymentMethodId = null;
      state.bookingId = null;
      state.paymentStatus = "idle";
      state.paymentError = null;
      state.error = null;
    },
    clearSetupIntentClientSecret: (state) => {
      state.setupIntentClientSecret = null;
    },
    resetPaymentAttempt: (state) => {
      state.paymentClientSecret = null;
      state.bookingId = null;
      state.paymentStatus = "idle";
      state.paymentError = null;
    },
    clearError: (state) => {
      state.error = null;
      state.paymentError = null;
    },
    clearPreCheckoutForm: (state) => {
      state.preCheckoutResponses = {};
      state.fileUploads = {};
    },
    hydratePreCheckoutFromSubmissions: (
      state,
      action: PayloadAction<SavedPreCheckoutSubmission[]>,
    ) => {
      const nextResponses: Record<number, string | UploadedFile[]> = {};
      const nextUploads: Record<number, FileUploadState> = {};
      for (const submission of action.payload) {
        const formData = submission.formData || {};
        for (const [key, value] of Object.entries(formData)) {
          const match = /^field_(\d+)$/.exec(key);
          if (match && typeof value === "string") {
            nextResponses[Number(match[1])] = value;
          } else if (key === "notes" && typeof value === "string") {
            nextResponses[submission.stepId] = value;
          }
        }
        for (const upload of submission.uploads || []) {
          const fieldId = Number(upload.fieldId);
          if (!Number.isInteger(fieldId) || fieldId <= 0) continue;
          if (!nextUploads[fieldId]) {
            nextUploads[fieldId] = {
              uploading: false,
              progress: 100,
              error: null,
              files: [],
            };
          }
          nextUploads[fieldId].files.push({
            filename: upload.file_name,
            path: upload.file_path,
            original_name: upload.file_name,
            size: upload.file_size,
            upload_id: `saved_${fieldId}_${upload.file_name}`,
          });
        }
      }
      state.preCheckoutResponses = nextResponses;
      state.fileUploads = nextUploads;
    },
  },
  extraReducers: (builder) => {
    // Fetch user boats
    builder.addCase(fetchUserBoats.pending, (state) => {
      state.isLoading = true;
      state.error = null;
    });
    builder.addCase(fetchUserBoats.fulfilled, (state, action) => {
      state.isLoading = false;
      state.boats = action.payload;
    });
    builder.addCase(fetchUserBoats.rejected, (state, action) => {
      state.isLoading = false;
      state.error = action.payload as string;
    });

    // Fetch boat types
    builder.addCase(fetchBoatTypes.pending, (state) => {
      state.isLoading = true;
      state.error = null;
    });
    builder.addCase(fetchBoatTypes.fulfilled, (state, action) => {
      state.isLoading = false;
      state.boatTypes = action.payload;
    });
    builder.addCase(fetchBoatTypes.rejected, (state, action) => {
      state.isLoading = false;
      state.error = action.payload as string;
    });

    // Create boat
    builder.addCase(createBoat.pending, (state) => {
      state.isLoading = true;
      state.error = null;
    });
    builder.addCase(createBoat.fulfilled, (state, action) => {
      state.isLoading = false;
      state.boats.push(action.payload);
      state.selectedBoat = action.payload;
    });
    builder.addCase(createBoat.rejected, (state, action) => {
      state.isLoading = false;
      state.error = action.payload as string;
    });
    builder.addCase(updateBoatDimensions.fulfilled, (state, action) => {
      const updated = action.payload;
      const idx = state.boats.findIndex((b) => b.id === updated.id);
      if (idx >= 0) state.boats[idx] = updated;
      if (state.selectedBoat?.id === updated.id) state.selectedBoat = updated;
    });

    // Fetch pre-checkout steps
    builder.addCase(fetchPreCheckoutSteps.pending, (state) => {
      state.isLoading = true;
      state.error = null;
    });
    builder.addCase(fetchPreCheckoutSteps.fulfilled, (state, action) => {
      state.isLoading = false;
      state.preCheckoutSteps = action.payload;
    });
    builder.addCase(fetchPreCheckoutSteps.rejected, (state, action) => {
      state.isLoading = false;
      state.error = action.payload as string;
    });

    // Create booking (deprecated)
    builder.addCase(createBooking.pending, (state) => {
      state.isLoading = true;
      state.error = null;
    });
    builder.addCase(createBooking.fulfilled, (state) => {
      state.isLoading = false;
    });
    builder.addCase(createBooking.rejected, (state, action) => {
      state.isLoading = false;
      state.error = action.payload as string;
    });

    // Create booking request (pre-confirm web flow)
    builder.addCase(createBookingRequest.pending, (state) => {
      state.isLoading = true;
      if (state.paymentStatus !== "succeeded") {
        state.paymentStatus = "processing";
      }
      state.error = null;
      state.paymentError = null;
      state.bookingId = null;
    });
    builder.addCase(createBookingRequest.fulfilled, (state, action) => {
      state.isLoading = false;
      state.bookingId = action.payload.bookingId;
      state.paymentStatus = "succeeded";
    });
    builder.addCase(createBookingRequest.rejected, (state, action) => {
      state.isLoading = false;
      if (state.paymentStatus === "succeeded") return;
      state.paymentStatus = "failed";
      state.paymentError = action.payload as string;
    });

    // Create payment intent
    builder.addCase(createPaymentIntent.pending, (state) => {
      state.isLoading = true;
      // Never clobber a confirmed success (stale duplicate requests).
      if (state.paymentStatus !== "succeeded") {
        state.paymentStatus = "processing";
      }
      state.error = null;
      state.paymentError = null;
      // Avoid rendering stale PaymentElement from a previous attempt.
      state.paymentClientSecret = null;
      state.bookingId = null;
    });
    builder.addCase(createPaymentIntent.fulfilled, (state, action) => {
      state.isLoading = false;
      state.paymentClientSecret = action.payload.clientSecret;
      state.bookingId = action.payload.bookingId;
      // Keep processing while the charge finishes; do not snap back to idle
      // (that caused brief failed/empty result flashes).
      if (state.paymentStatus !== "succeeded") {
        state.paymentStatus = "processing";
      }
    });
    builder.addCase(createPaymentIntent.rejected, (state, action) => {
      state.isLoading = false;
      if (state.paymentStatus === "succeeded") return;
      state.paymentStatus = "failed";
      state.paymentError = action.payload as string;
    });

    // Saved payment methods
    builder.addCase(fetchSavedPaymentMethods.pending, (state) => {
      state.isLoading = true;
      state.error = null;
    });
    builder.addCase(fetchSavedPaymentMethods.fulfilled, (state, action) => {
      state.isLoading = false;
      state.paymentMethods = action.payload.methods;
      state.defaultPaymentMethodId = action.payload.defaultPaymentMethodId;
    });
    builder.addCase(fetchSavedPaymentMethods.rejected, (state, action) => {
      state.isLoading = false;
      state.error = action.payload as string;
    });

    // Setup intent
    builder.addCase(createSetupIntent.pending, (state) => {
      state.isLoading = true;
      state.error = null;
      state.paymentError = null;
    });
    builder.addCase(createSetupIntent.fulfilled, (state, action) => {
      state.isLoading = false;
      state.setupIntentClientSecret = action.payload;
    });
    builder.addCase(createSetupIntent.rejected, (state, action) => {
      state.isLoading = false;
      state.paymentError = action.payload as string;
    });

    // Confirm booking
    builder.addCase(confirmBooking.pending, (state) => {
      state.isLoading = true;
      state.error = null;
    });
    builder.addCase(confirmBooking.fulfilled, (state) => {
      state.isLoading = false;
      state.paymentStatus = "succeeded";
    });
    builder.addCase(confirmBooking.rejected, (state, action) => {
      state.isLoading = false;
      state.error = action.payload as string;
    });

    // Upload file
    builder.addCase(uploadPreCheckoutFile.pending, (state, action) => {
      const fieldId = action.meta.arg.fieldId;
      if (!state.fileUploads[fieldId]) {
        state.fileUploads[fieldId] = {
          uploading: false,
          progress: 0,
          error: null,
          files: [],
        };
      }
      state.fileUploads[fieldId].uploading = true;
      state.fileUploads[fieldId].progress = 0;
      state.fileUploads[fieldId].error = null;
    });
    builder.addCase(uploadPreCheckoutFile.fulfilled, (state, action) => {
      const { fieldId, file } = action.payload;
      if (state.fileUploads[fieldId]) {
        state.fileUploads[fieldId].uploading = false;
        state.fileUploads[fieldId].progress = 100;
        state.fileUploads[fieldId].files.push(file);
        // Update preCheckoutResponses with the files array
        state.preCheckoutResponses[fieldId] = state.fileUploads[fieldId].files;
      }
    });
    builder.addCase(uploadPreCheckoutFile.rejected, (state, action) => {
      const fieldId = action.meta.arg.fieldId;
      if (state.fileUploads[fieldId]) {
        state.fileUploads[fieldId].uploading = false;
        state.fileUploads[fieldId].error = action.payload as string;
      }
    });

    builder.addCase(fetchBookingReviewItems.pending, (state) => {
      state.reviewItemsLoading = true;
    });
    builder.addCase(fetchBookingReviewItems.fulfilled, (state, action) => {
      state.reviewItemsLoading = false;
      state.reviewItems = action.payload;
    });
    builder.addCase(fetchBookingReviewItems.rejected, (state) => {
      state.reviewItemsLoading = false;
      state.reviewItems = [];
    });

    builder.addCase(fetchBookingQuote.pending, (state) => {
      state.quoteLoading = true;
      state.quoteError = null;
    });
    builder.addCase(fetchBookingQuote.fulfilled, (state, action) => {
      state.quoteLoading = false;
      state.quote = action.payload;
    });
    builder.addCase(fetchBookingQuote.rejected, (state, action) => {
      state.quoteLoading = false;
      state.quote = null;
      state.quoteError = action.payload as string;
    });
  },
});

export const {
  setSelectedBoat,
  setPreCheckoutResponse,
  initFileUpload,
  setUploadProgress,
  removeUploadedFile,
  clearFileUploads,
  setPaymentStatus,
  setPaymentError,
  clearBookingState,
  clearSetupIntentClientSecret,
  resetPaymentAttempt,
  clearError,
  clearPreCheckoutForm,
  hydratePreCheckoutFromSubmissions,
} = bookingSlice.actions;
export default bookingSlice.reducer;
