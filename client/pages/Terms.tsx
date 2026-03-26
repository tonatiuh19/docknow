import { useEffect } from "react";
import { motion } from "framer-motion";
import { FileText, Clock } from "lucide-react";
import Layout from "@/components/Layout";
import MetaHelmet from "@/components/MetaHelmet";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { fetchContentPage } from "@/store/slices/contentSlice";

const Terms = () => {
  const dispatch = useAppDispatch();
  const { pages, loading, error } = useAppSelector((state) => state.content);
  const page = pages["terms-of-service"];

  useEffect(() => {
    if (!page) {
      dispatch(fetchContentPage("terms-of-service"));
    }
  }, [dispatch, page]);

  return (
    <Layout>
      <MetaHelmet
        title="Terms of Service – DockNow"
        description="Read DockNow's Terms of Service to understand the rules and guidelines for using our marina booking platform."
      />

      {/* Hero */}
      <section className="relative bg-gradient-to-br from-primary/10 via-primary/5 to-background pt-24 pb-12">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="flex flex-col items-center text-center"
          >
            <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mb-5">
              <FileText className="w-7 h-7 text-primary" />
            </div>
            <h1 className="text-4xl font-bold text-foreground mb-3">
              {page?.title_en ?? "Terms of Service"}
            </h1>
            {page?.updated_at && (
              <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <Clock className="w-4 h-4" />
                Last updated:{" "}
                {new Date(page.updated_at).toLocaleDateString("en-US", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </p>
            )}
          </motion.div>
        </div>
      </section>

      {/* Content */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {loading && !page && (
          <div className="flex justify-center py-20">
            <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        )}

        {error && !page && (
          <div className="text-center py-20 text-muted-foreground">
            <p>Unable to load content. Please try again later.</p>
          </div>
        )}

        {page && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.1 }}
            className="prose prose-slate max-w-none
              prose-headings:font-semibold prose-headings:text-foreground
              prose-h1:text-3xl prose-h1:mb-6
              prose-h2:text-xl prose-h2:mt-10 prose-h2:mb-4 prose-h2:border-b prose-h2:border-border prose-h2:pb-2
              prose-h3:text-base prose-h3:mt-6 prose-h3:mb-3
              prose-p:text-muted-foreground prose-p:leading-relaxed
              prose-li:text-muted-foreground
              prose-strong:text-foreground
              prose-a:text-primary hover:prose-a:underline"
            dangerouslySetInnerHTML={{ __html: page.content_en }}
          />
        )}
      </section>
    </Layout>
  );
};

export default Terms;
