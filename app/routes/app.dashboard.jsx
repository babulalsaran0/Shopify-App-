import { useLoaderData } from "react-router";
import { boundary } from "@shopify/shopify-app-react-router/server";
import { authenticate } from "../shopify.server";

export const loader = async ({ request }) => {
  try {
    const { admin } = await authenticate.admin(request);

    // Query simple counts for a basic dashboard
    const response = await admin.graphql(`#graphql
      query dashboardCounts {
        shop {
          name
        }
        products {
          totalCount
        }
        orders {
          totalCount
        }
      }
    `);
    const json = await response.json();

    return json.data || null;
  } catch (resp) {
    // If authenticate.admin throws a Response (redirect to auth), catch it and
    // return a friendly object so the UI can show a re-auth link instead of
    // letting the framework render "Handling response".
    try {
      const location = resp?.headers?.get
        ? resp.headers.get("location") || resp.headers.get("Location")
        : undefined;

      return { _needsAuth: true, _authLocation: location || "/auth" };
    } catch (e) {
      // If something else happened, rethrow so the boundary can handle it.
      throw resp;
    }
  }
};

export default function Dashboard() {
  const data = useLoaderData();
  // If the loader indicated the request needs re-authentication, show a
  // friendly message and a button that opens the auth flow at the top-level
  // window (necessary when running as an embedded Shopify app).
  if (data?._needsAuth) {
    const authUrl = data._authLocation || "/auth";

    return (
      <s-page heading="Dashboard">
        <s-section heading="Authentication required">
          <s-paragraph>
            This app needs to re-authenticate with the store. Click the button
            below to re-authorize.
          </s-paragraph>
          <s-button
            onClick={() => {
              // Open at top-level so Shopify can perform the OAuth flow.
              // Use window.top to escape the embedded iframe.
              if (typeof window !== "undefined") {
                window.top.location.href = authUrl;
              }
            }}
          >
            Re-authenticate
          </s-button>
        </s-section>
      </s-page>
    );
  }

  return (
    <s-page heading="Dashboard">
      <s-section heading="Overview">
        <s-stack direction="inline" gap="base">
          <s-card>
            <s-stack gap="tight" direction="block">
              <s-text>Products</s-text>
              <s-heading>{data?.products?.totalCount ?? "—"}</s-heading>
            </s-stack>
          </s-card>

          <s-card>
            <s-stack gap="tight" direction="block">
              <s-text>Orders</s-text>
              <s-heading>{data?.orders?.totalCount ?? "—"}</s-heading>
            </s-stack>
          </s-card>
        </s-stack>
      </s-section>

      <s-section heading="Shop">
        <s-paragraph>{data?.shop?.name ?? "—"}</s-paragraph>
      </s-section>
    </s-page>
  );
}

export const headers = (headersArgs) => boundary.headers(headersArgs);
