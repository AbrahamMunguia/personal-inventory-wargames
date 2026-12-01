import type { ReactElement } from "react";
import { render } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import messages from "@/messages/en.json";
import { formats } from "@/i18n/formats";

export function renderWithIntl(ui: ReactElement) {
  return render(
    <NextIntlClientProvider
      locale="en"
      messages={messages}
      formats={formats}
      timeZone="UTC"
    >
      {ui}
    </NextIntlClientProvider>,
  );
}
