import type { NextPageWithLayout } from "~/pages/_app";
import { getDashboardLayout } from "~/components/Dashboard";
import ScheduleView from "~/views/schedule";

const SchedulePage: NextPageWithLayout = () => <ScheduleView />;

SchedulePage.getLayout = (page) => getDashboardLayout(page);

export default SchedulePage;
