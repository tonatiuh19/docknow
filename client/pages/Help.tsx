import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  ChevronDown,
  ChevronUp,
  Send,
  CheckCircle,
  LifeBuoy,
  MessageSquare,
  BookOpen,
  Ticket,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { useFormik } from "formik";
import * as Yup from "yup";
import Layout from "@/components/Layout";
import MetaHelmet from "@/components/MetaHelmet";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  fetchFaqCategories,
  fetchFaqQuestions,
  setActiveCategory,
  setSearchTerm,
} from "@/store/slices/faqSlice";
import {
  createSupportTicket,
  clearSubmitState,
} from "@/store/slices/supportSlice";
import type { FaqQuestion } from "@shared/api";

// ─── Validation ───────────────────────────────────────────────────────────────

const ticketSchema = Yup.object({
  name: Yup.string().required("Name is required"),
  email: Yup.string().email("Invalid email").required("Email is required"),
  phone: Yup.string(),
  subject: Yup.string()
    .min(5, "Subject too short")
    .required("Subject is required"),
  category: Yup.string().required("Category is required"),
  priority: Yup.string().required("Priority is required"),
  message: Yup.string()
    .min(20, "Please describe your issue (min 20 chars)")
    .required("Message is required"),
});

// ─── Sub-components ───────────────────────────────────────────────────────────

const FaqItem: React.FC<{ question: FaqQuestion; index: number }> = ({
  question,
  index,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.04 }}
      className="border border-white/10 rounded-2xl overflow-hidden bg-navy-900/40 hover:bg-navy-900/60 transition-colors"
    >
      <button
        className="w-full flex items-center justify-between p-5 text-left"
        onClick={() => setIsOpen((v) => !v)}
      >
        <span className="text-white font-medium pr-4">{question.question}</span>
        {isOpen ? (
          <ChevronUp className="w-4 h-4 text-ocean-400 flex-shrink-0" />
        ) : (
          <ChevronDown className="w-4 h-4 text-ocean-400 flex-shrink-0" />
        )}
      </button>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="px-5 pb-5 text-navy-200 text-sm leading-relaxed border-t border-white/10 pt-4">
              {question.answer}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

// ─── Main Page ────────────────────────────────────────────────────────────────

const Help: React.FC = () => {
  const dispatch = useAppDispatch();
  const {
    categories,
    questions,
    categoriesLoading,
    questionsLoading,
    activeCategory,
    searchTerm,
  } = useAppSelector((state) => state.faq);
  const {
    submitLoading,
    submitSuccess,
    createdTicket,
    error: supportError,
  } = useAppSelector((state) => state.support);
  const { user, isAuthenticated } = useAppSelector((state) => state.auth);

  const [activeTab, setActiveTab] = useState<"faq" | "contact">("faq");

  // Load FAQ data on mount
  useEffect(() => {
    dispatch(fetchFaqCategories());
    dispatch(fetchFaqQuestions({}));
  }, [dispatch]);

  // Filter questions when category/search changes
  useEffect(() => {
    dispatch(
      fetchFaqQuestions({
        category: activeCategory || undefined,
        search: searchTerm || undefined,
      }),
    );
  }, [dispatch, activeCategory, searchTerm]);

  // Reset form state when switching to contact tab
  useEffect(() => {
    if (activeTab === "contact") dispatch(clearSubmitState());
  }, [activeTab, dispatch]);

  const formik = useFormik({
    initialValues: {
      name: user?.full_name || "",
      email: user?.email || "",
      phone: "",
      subject: "",
      category: "",
      priority: "medium",
      message: "",
    },
    enableReinitialize: true,
    validationSchema: ticketSchema,
    onSubmit: (values, { resetForm }) => {
      dispatch(
        createSupportTicket({
          name: values.name,
          email: values.email,
          phone: values.phone || undefined,
          subject: values.subject,
          category: values.category as any,
          priority: values.priority as any,
          message: values.message,
        }),
      ).then((result) => {
        if (createSupportTicket.fulfilled.match(result)) {
          resetForm();
        }
      });
    },
  });

  const filteredQuestions = questions;
  const featuredQuestions = questions.filter((q) => q.is_featured).slice(0, 6);

  return (
    <Layout>
      <MetaHelmet
        title="Help Center | DockNow"
        description="Find answers to common questions and get support from the DockNow team."
      />

      {/* Hero */}
      <div className="relative bg-gradient-to-br from-navy-950 via-navy-900 to-ocean-950 pt-28 pb-20 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-ocean-500/10 via-transparent to-transparent pointer-events-none" />
        <div className="max-w-4xl mx-auto px-4 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="w-16 h-16 bg-ocean-500/20 rounded-2xl flex items-center justify-center mx-auto mb-6"
          >
            <LifeBuoy className="w-8 h-8 text-ocean-400" />
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-4xl md:text-5xl font-bold text-white mb-4"
          >
            Help Center
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-navy-200 text-lg mb-8"
          >
            Find answers instantly or reach our support team.
          </motion.p>

          {/* Tab switcher */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.3 }}
            className="inline-flex bg-navy-900/60 border border-white/10 rounded-2xl p-1 mb-8"
          >
            <button
              onClick={() => setActiveTab("faq")}
              className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-medium transition-all ${
                activeTab === "faq"
                  ? "bg-ocean-500 text-white shadow-lg shadow-ocean-500/30"
                  : "text-navy-200 hover:text-white"
              }`}
            >
              <BookOpen className="w-4 h-4" />
              FAQ
            </button>
            <button
              onClick={() => setActiveTab("contact")}
              className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-medium transition-all ${
                activeTab === "contact"
                  ? "bg-ocean-500 text-white shadow-lg shadow-ocean-500/30"
                  : "text-navy-200 hover:text-white"
              }`}
            >
              <MessageSquare className="w-4 h-4" />
              Contact Support
            </button>
          </motion.div>
        </div>
      </div>

      <div className="bg-navy-950 min-h-screen py-12">
        <div className="max-w-5xl mx-auto px-4">
          {/* ── FAQ Tab ─────────────────────────────────────────────── */}
          <AnimatePresence mode="wait">
            {activeTab === "faq" && (
              <motion.div
                key="faq"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
              >
                {/* Search bar */}
                <div className="relative mb-8">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-navy-400" />
                  <Input
                    value={searchTerm}
                    onChange={(e) => dispatch(setSearchTerm(e.target.value))}
                    placeholder="Search questions…"
                    className="pl-12 bg-navy-900/40 border-white/10 text-white placeholder:text-navy-400 rounded-2xl h-12 focus:ring-ocean-500"
                  />
                </div>

                {/* Category chips */}
                {!categoriesLoading && (
                  <div className="flex flex-wrap gap-2 mb-8">
                    <button
                      onClick={() => dispatch(setActiveCategory(null))}
                      className={`px-4 py-1.5 rounded-full text-sm font-medium border transition-all ${
                        !activeCategory
                          ? "bg-ocean-500 border-ocean-500 text-white"
                          : "border-white/10 text-navy-200 hover:border-ocean-500/50 hover:text-white"
                      }`}
                    >
                      All
                    </button>
                    {categories.map((cat) => (
                      <button
                        key={cat.slug}
                        onClick={() => dispatch(setActiveCategory(cat.slug))}
                        className={`px-4 py-1.5 rounded-full text-sm font-medium border transition-all ${
                          activeCategory === cat.slug
                            ? "bg-ocean-500 border-ocean-500 text-white"
                            : "border-white/10 text-navy-200 hover:border-ocean-500/50 hover:text-white"
                        }`}
                      >
                        {cat.name}
                        <span className="ml-1.5 text-xs opacity-60">
                          ({cat.question_count})
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {/* Featured questions (only when no filter active) */}
                {!activeCategory &&
                  !searchTerm &&
                  featuredQuestions.length > 0 && (
                    <div className="mb-10">
                      <h2 className="text-white text-lg font-semibold mb-4 flex items-center gap-2">
                        <span className="w-2 h-2 bg-ocean-400 rounded-full" />
                        Popular Questions
                      </h2>
                      <div className="space-y-3">
                        {featuredQuestions.map((q, i) => (
                          <FaqItem key={q.id} question={q} index={i} />
                        ))}
                      </div>
                    </div>
                  )}

                {/* All / filtered questions */}
                {questionsLoading ? (
                  <div className="flex items-center justify-center py-20">
                    <Loader2 className="w-8 h-8 text-ocean-400 animate-spin" />
                  </div>
                ) : filteredQuestions.length > 0 ? (
                  <div>
                    {(activeCategory || searchTerm) && (
                      <h2 className="text-white text-lg font-semibold mb-4">
                        {filteredQuestions.length} result
                        {filteredQuestions.length !== 1 ? "s" : ""}
                      </h2>
                    )}
                    <div className="space-y-3">
                      {filteredQuestions.map((q, i) => (
                        <FaqItem key={q.id} question={q} index={i} />
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-20 text-navy-400">
                    <Search className="w-10 h-10 mx-auto mb-3 opacity-40" />
                    <p className="text-lg font-medium text-white">
                      No results found
                    </p>
                    <p className="text-sm mt-1">
                      Try a different keyword or browse all categories.
                    </p>
                    <Button
                      variant="outline"
                      className="mt-6 border-ocean-500/50 text-ocean-400 hover:bg-ocean-500/10"
                      onClick={() => setActiveTab("contact")}
                    >
                      Contact Support
                    </Button>
                  </div>
                )}
              </motion.div>
            )}

            {/* ── Contact Tab ────────────────────────────────────────── */}
            {activeTab === "contact" && (
              <motion.div
                key="contact"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="max-w-2xl mx-auto"
              >
                {submitSuccess && createdTicket ? (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="text-center py-16"
                  >
                    <div className="w-20 h-20 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
                      <CheckCircle className="w-10 h-10 text-green-400" />
                    </div>
                    <h2 className="text-2xl font-bold text-white mb-2">
                      Ticket Submitted!
                    </h2>
                    <p className="text-navy-200 mb-4">
                      We'll respond within 24 hours.
                    </p>
                    <div className="inline-flex items-center gap-3 bg-navy-900/60 border border-white/10 rounded-2xl px-6 py-4 mb-8">
                      <Ticket className="w-5 h-5 text-ocean-400" />
                      <div className="text-left">
                        <div className="text-xs text-navy-400">
                          Ticket Number
                        </div>
                        <div className="text-lg font-bold text-white tracking-wider">
                          {createdTicket.ticketNumber}
                        </div>
                      </div>
                    </div>
                    <p className="text-xs text-navy-400 mb-6">
                      Save this number as your reference.
                    </p>
                    <Button
                      onClick={() => {
                        dispatch(clearSubmitState());
                      }}
                      className="bg-ocean-500 hover:bg-ocean-600 text-white rounded-xl"
                    >
                      Submit Another Ticket
                    </Button>
                  </motion.div>
                ) : (
                  <Card className="bg-navy-900/40 border-white/10">
                    <CardHeader>
                      <CardTitle className="text-white flex items-center gap-2">
                        <MessageSquare className="w-5 h-5 text-ocean-400" />
                        Contact Support
                      </CardTitle>
                      <p className="text-navy-300 text-sm mt-1">
                        Fill out the form below and we'll get back to you within
                        24 hours.
                      </p>
                    </CardHeader>
                    <CardContent>
                      {supportError && (
                        <div className="flex items-start gap-3 bg-red-500/10 border border-red-500/20 rounded-xl p-4 mb-6">
                          <AlertCircle className="w-5 h-5 text-red-400 mt-0.5 flex-shrink-0" />
                          <p className="text-red-300 text-sm">{supportError}</p>
                        </div>
                      )}
                      <form
                        onSubmit={formik.handleSubmit}
                        className="space-y-5"
                      >
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <Label className="text-navy-200 text-sm mb-1.5">
                              Full Name <span className="text-red-400">*</span>
                            </Label>
                            <Input
                              name="name"
                              value={formik.values.name}
                              onChange={formik.handleChange}
                              onBlur={formik.handleBlur}
                              placeholder="John Doe"
                              className="bg-navy-950/40 border-white/10 text-white placeholder:text-navy-500 rounded-xl"
                            />
                            {formik.touched.name && formik.errors.name && (
                              <p className="text-red-400 text-xs mt-1">
                                {formik.errors.name}
                              </p>
                            )}
                          </div>
                          <div>
                            <Label className="text-navy-200 text-sm mb-1.5">
                              Email <span className="text-red-400">*</span>
                            </Label>
                            <Input
                              name="email"
                              type="email"
                              value={formik.values.email}
                              onChange={formik.handleChange}
                              onBlur={formik.handleBlur}
                              placeholder="you@example.com"
                              className="bg-navy-950/40 border-white/10 text-white placeholder:text-navy-500 rounded-xl"
                            />
                            {formik.touched.email && formik.errors.email && (
                              <p className="text-red-400 text-xs mt-1">
                                {formik.errors.email}
                              </p>
                            )}
                          </div>
                        </div>

                        <div>
                          <Label className="text-navy-200 text-sm mb-1.5">
                            Phone (optional)
                          </Label>
                          <Input
                            name="phone"
                            value={formik.values.phone}
                            onChange={formik.handleChange}
                            placeholder="+1 (555) 000-0000"
                            className="bg-navy-950/40 border-white/10 text-white placeholder:text-navy-500 rounded-xl"
                          />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <Label className="text-navy-200 text-sm mb-1.5">
                              Category <span className="text-red-400">*</span>
                            </Label>
                            <Select
                              value={formik.values.category}
                              onValueChange={(v) =>
                                formik.setFieldValue("category", v)
                              }
                            >
                              <SelectTrigger className="bg-navy-950/40 border-white/10 text-white rounded-xl">
                                <SelectValue placeholder="Select category" />
                              </SelectTrigger>
                              <SelectContent className="bg-navy-950 border-white/10 text-white">
                                <SelectItem value="booking">Booking</SelectItem>
                                <SelectItem value="payment">Payment</SelectItem>
                                <SelectItem value="technical">
                                  Technical
                                </SelectItem>
                                <SelectItem value="account">Account</SelectItem>
                                <SelectItem value="marina">Marina</SelectItem>
                                <SelectItem value="other">Other</SelectItem>
                              </SelectContent>
                            </Select>
                            {formik.touched.category &&
                              formik.errors.category && (
                                <p className="text-red-400 text-xs mt-1">
                                  {formik.errors.category}
                                </p>
                              )}
                          </div>
                          <div>
                            <Label className="text-navy-200 text-sm mb-1.5">
                              Priority
                            </Label>
                            <Select
                              value={formik.values.priority}
                              onValueChange={(v) =>
                                formik.setFieldValue("priority", v)
                              }
                            >
                              <SelectTrigger className="bg-navy-950/40 border-white/10 text-white rounded-xl">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent className="bg-navy-950 border-white/10 text-white">
                                <SelectItem value="low">Low</SelectItem>
                                <SelectItem value="medium">Medium</SelectItem>
                                <SelectItem value="high">High</SelectItem>
                                <SelectItem value="urgent">Urgent</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>

                        <div>
                          <Label className="text-navy-200 text-sm mb-1.5">
                            Subject <span className="text-red-400">*</span>
                          </Label>
                          <Input
                            name="subject"
                            value={formik.values.subject}
                            onChange={formik.handleChange}
                            onBlur={formik.handleBlur}
                            placeholder="Brief description of your issue"
                            className="bg-navy-950/40 border-white/10 text-white placeholder:text-navy-500 rounded-xl"
                          />
                          {formik.touched.subject && formik.errors.subject && (
                            <p className="text-red-400 text-xs mt-1">
                              {formik.errors.subject}
                            </p>
                          )}
                        </div>

                        <div>
                          <Label className="text-navy-200 text-sm mb-1.5">
                            Message <span className="text-red-400">*</span>
                          </Label>
                          <Textarea
                            name="message"
                            value={formik.values.message}
                            onChange={formik.handleChange}
                            onBlur={formik.handleBlur}
                            placeholder="Please describe your issue in detail…"
                            rows={5}
                            className="bg-navy-950/40 border-white/10 text-white placeholder:text-navy-500 rounded-xl resize-none"
                          />
                          {formik.touched.message && formik.errors.message && (
                            <p className="text-red-400 text-xs mt-1">
                              {formik.errors.message}
                            </p>
                          )}
                        </div>

                        <Button
                          type="submit"
                          disabled={submitLoading || !formik.isValid}
                          className="w-full bg-ocean-500 hover:bg-ocean-600 text-white rounded-xl h-12 font-medium transition-all hover:shadow-glow disabled:opacity-50"
                        >
                          {submitLoading ? (
                            <>
                              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                              Submitting…
                            </>
                          ) : (
                            <>
                              <Send className="w-4 h-4 mr-2" />
                              Submit Ticket
                            </>
                          )}
                        </Button>
                      </form>
                    </CardContent>
                  </Card>
                )}

                {/* My tickets (authenticated) */}
                {isAuthenticated && (
                  <div className="mt-6 text-center">
                    <p className="text-navy-400 text-sm">
                      Want to see your past tickets?{" "}
                      <button
                        onClick={() =>
                          (window.location.href = "/profile?tab=tickets")
                        }
                        className="text-ocean-400 hover:text-ocean-300 underline"
                      >
                        View in Profile
                      </button>
                    </p>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </Layout>
  );
};

export default Help;
