import Link from "next/link";
import { useRouter } from "next/router";
import { Button } from "@headlessui/react";
import { t } from "@lingui/core/macro";
import { useLingui } from "@lingui/react";
import { useTheme } from "next-themes";
import { Fragment, useEffect, useMemo, useState } from "react";
import { HiBolt, HiCalendarDays, HiChartBar } from "react-icons/hi2";
import {
  TbLayoutSidebarLeftCollapse,
  TbLayoutSidebarLeftExpand,
} from "react-icons/tb";
import { twMerge } from "tailwind-merge";

import type { Subscription } from "@kan/shared/utils";
import { useGetWorkspace } from "@kan/api-client/hooks";
import { env } from "@kan/shared/env";
import { hasActiveSubscription } from "@kan/shared/utils";

import type { KeyboardShortcut } from "~/providers/keyboard-shortcuts";
import boardsIconDark from "~/assets/boards-dark.json";
import boardsIconLight from "~/assets/boards-light.json";
import membersIconDark from "~/assets/members-dark.json";
import membersIconLight from "~/assets/members-light.json";
import settingsIconDark from "~/assets/settings-dark.json";
import settingsIconLight from "~/assets/settings-light.json";
import templatesIconDark from "~/assets/templates-dark.json";
import templatesIconLight from "~/assets/templates-light.json";
import ButtonComponent from "~/components/Button";
import ReactiveButton from "~/components/ReactiveButton";
import UserMenu from "~/components/UserMenu";
import WorkspaceMenu from "~/components/WorkspaceMenu";
import { useWorkspace } from "~/providers/workspace";
import { getLogoImage, getLogoText } from "~/utils/appearance";

interface SideNavigationProps {
  user: UserType;
  isLoading: boolean;
  onCloseSideNav?: () => void;
}

interface UserType {
  displayName?: string | null | undefined;
  email?: string | null | undefined;
  image?: string | null | undefined;
}

export default function SideNavigation({
  user,
  isLoading,
  onCloseSideNav,
}: SideNavigationProps) {
  const router = useRouter();
  const { workspace } = useWorkspace();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isInitialised, setIsInitialised] = useState(false);

  const { data: workspaceData } = useGetWorkspace(workspace.publicId, {
    query: {
      enabled: !!workspace.publicId && workspace.publicId.length >= 12,
      select: (res) => res.data,
    },
  });

  const subscriptions = workspaceData?.subscriptions as
    Subscription[] | undefined;

  useEffect(() => {
    const savedState = localStorage.getItem("kan_sidebar-collapsed");
    if (savedState !== null) {
      setIsCollapsed(Boolean(JSON.parse(savedState)));
    }
    setIsInitialised(true);
  }, []);

  useEffect(() => {
    if (isInitialised) {
      localStorage.setItem(
        "kan_sidebar-collapsed",
        JSON.stringify(isCollapsed),
      );
    }
  }, [isCollapsed, isInitialised]);

  const { pathname } = router;

  const { resolvedTheme } = useTheme();

  const { i18n } = useLingui();

  const isCloudEnv = env("NEXT_PUBLIC_KAN_ENV") === "cloud";

  const isDarkMode = resolvedTheme === "dark";

  const logoText = getLogoText();
  const logoImage = getLogoImage();

  const navigation: {
    name: string;
    href: string;
    icon: object;
    keyboardShortcut: KeyboardShortcut;
  }[] = useMemo(
    () => [
      {
        name: t`Boards`,
        href: "/boards",
        icon: isDarkMode ? boardsIconDark : boardsIconLight,
        keyboardShortcut: {
          type: "SEQUENCE",
          strokes: [{ key: "G" }, { key: "B" }],
          action: () => router.push("/boards"),
          group: "NAVIGATION",
          description: t`Go to boards`,
        },
      },
      {
        name: t`Templates`,
        href: "/templates",
        icon: isDarkMode ? templatesIconDark : templatesIconLight,
        keyboardShortcut: {
          type: "SEQUENCE",
          strokes: [{ key: "G" }, { key: "T" }],
          action: () => router.push("/templates"),
          group: "NAVIGATION",
          description: t`Go to templates`,
        },
      },
      {
        name: t`Members`,
        href: "/members",
        icon: isDarkMode ? membersIconDark : membersIconLight,
        keyboardShortcut: {
          type: "SEQUENCE",
          strokes: [{ key: "G" }, { key: "M" }],
          action: () => router.push("/members"),
          group: "NAVIGATION",
          description: t`Go to members`,
        },
      },
      {
        name: t`Settings`,
        href: "/settings",
        icon: isDarkMode ? settingsIconDark : settingsIconLight,
        keyboardShortcut: {
          type: "SEQUENCE",
          strokes: [{ key: "G" }, { key: "S" }],
          action: () => router.push("/settings"),
          group: "NAVIGATION",
          description: t`Go to settings`,
        },
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [isDarkMode, i18n.locale],
  );

  const toggleCollapse = () => {
    setIsCollapsed(!isCollapsed);
  };

  return (
    <>
      <nav
        className={twMerge(
          "flex h-full w-64 flex-col justify-between border-r border-light-300 bg-gradient-to-b from-light-50 to-light-100 p-3 md:border-r-0 md:py-0 md:pl-0 dark:border-dark-300 dark:from-dark-50 dark:to-dark-100",
          isCollapsed && "md:w-auto",
        )}
      >
        <div>
          <div className="hidden h-[45px] items-center justify-between pb-3 md:flex">
            {!isCollapsed && (
              <Link href="/" className="block">
                {logoImage ? (
                  // eslint-disable-next-line @next/next/no-img-element -- localStorage data URL, not a remote image
                  <img
                    src={logoImage}
                    alt={t`Logo`}
                    className="h-7 w-auto max-w-[140px] object-contain"
                  />
                ) : (
                  <h1 className="text-gradient pl-2 text-[17px] font-extrabold tracking-tight">
                    {logoText ?? "kan.bn"}
                  </h1>
                )}
              </Link>
            )}
            <Button
              onClick={toggleCollapse}
              className={twMerge(
                "flex h-8 items-center justify-center rounded-md hover:bg-light-200 dark:hover:bg-dark-200",
                isCollapsed ? "w-full" : "w-8",
              )}
            >
              {isCollapsed ? (
                <TbLayoutSidebarLeftExpand
                  size={18}
                  className="text-light-900 dark:text-dark-900"
                />
              ) : (
                <TbLayoutSidebarLeftCollapse
                  size={18}
                  className="text-light-900 dark:text-dark-900"
                />
              )}
            </Button>
          </div>
          <div className="mx-1 mb-4 hidden w-auto border-b border-light-300 md:block dark:border-dark-400" />

          <WorkspaceMenu isCollapsed={isCollapsed} />
          <ul role="list" className="space-y-1">
            {navigation.map((item, index) => (
              <Fragment key={item.name}>
                {index === 0 && (
                  <>
                    <li>
                      <Link
                        href="/schedule"
                        className={twMerge(
                          "flex h-[34px] items-center rounded-md p-1.5 text-sm leading-6 font-normal transition-colors duration-150",
                          isCollapsed ? "md:justify-center" : "justify-between",
                          pathname.includes("/schedule")
                            ? "bg-accent-500/10 font-medium text-accent-700 dark:bg-accent-400/15 dark:text-accent-200"
                            : "text-neutral-600 hover:bg-light-200 hover:text-light-1000 dark:text-dark-900 dark:hover:bg-dark-200",
                        )}
                      >
                        <div className="flex items-center gap-x-3">
                          <HiCalendarDays size={18} className="text-dark-900 dark:text-dark-1000" />
                          <span className={isCollapsed ? "md:hidden" : ""}>{t`Schedule`}</span>
                        </div>
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/report"
                        className={twMerge(
                          "flex h-[34px] items-center rounded-md p-1.5 text-sm leading-6 font-normal transition-colors duration-150",
                          isCollapsed ? "md:justify-center" : "justify-between",
                          pathname.includes("/report")
                            ? "bg-accent-500/10 font-medium text-accent-700 dark:bg-accent-400/15 dark:text-accent-200"
                            : "text-neutral-600 hover:bg-light-200 hover:text-light-1000 dark:text-dark-900 dark:hover:bg-dark-200",
                        )}
                      >
                        <div className="flex items-center gap-x-3">
                          <HiChartBar size={18} className="text-dark-900 dark:text-dark-1000" />
                          <span className={isCollapsed ? "md:hidden" : ""}>{t`Report`}</span>
                        </div>
                      </Link>
                    </li>
                  </>
                )}
                <li>
                  <ReactiveButton
                    href={item.href}
                    current={pathname.includes(item.href)}
                    name={item.name}
                    json={item.icon}
                    isCollapsed={isCollapsed}
                    onCloseSideNav={onCloseSideNav}
                    keyboardShortcut={item.keyboardShortcut}
                  />
                </li>
              </Fragment>
            ))}
          </ul>
        </div>

        <div className="space-y-2">
          <UserMenu
            displayName={user.displayName ?? undefined}
            email={user.email ?? "Email not provided?"}
            imageUrl={user.image ?? undefined}
            isLoading={isLoading}
            isCollapsed={isCollapsed}
            onCloseSideNav={onCloseSideNav}
          />
          {isCloudEnv &&
            !hasActiveSubscription(subscriptions, "pro") &&
            !hasActiveSubscription(subscriptions, "team") && (
              <div className={twMerge(isCollapsed && "flex justify-center")}>
                {isCollapsed ? (
                  <ButtonComponent
                    iconLeft={<HiBolt />}
                    variant="secondary"
                    href={`/upgrade/select-plan?plan=team&workspacePublicId=${workspace.publicId}&returnUrl=${encodeURIComponent("/settings/billing")}`}
                    aria-label={t`Start free trial`}
                    title={t`Start free trial`}
                    iconOnly
                  />
                ) : (
                  <ButtonComponent
                    iconLeft={<HiBolt />}
                    fullWidth
                    variant="secondary"
                    href={`/upgrade/select-plan?plan=team&workspacePublicId=${workspace.publicId}&returnUrl=${encodeURIComponent("/settings/billing")}`}
                  >
                    {t`Start free trial`}
                  </ButtonComponent>
                )}
              </div>
            )}
        </div>
      </nav>
    </>
  );
}
