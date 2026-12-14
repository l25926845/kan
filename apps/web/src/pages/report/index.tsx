import type { NextPageWithLayout } from "~/pages/_app";
import { getDashboardLayout } from "~/components/Dashboard";
import ReportView from "~/views/report";

const ReportPage: NextPageWithLayout = () => <ReportView />;

ReportPage.getLayout = (page) => getDashboardLayout(page);

export default ReportPage;
