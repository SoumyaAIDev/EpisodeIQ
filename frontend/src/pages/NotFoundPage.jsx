
import { Link } from "react-router-dom";
import { Button, EmptyState } from "../components/ui.jsx";

export default function NotFoundPage() {
  return (
    <EmptyState
      title="This page doesn't exist"
      text="Check the address, or go back to your library."
      action={
        <Link to="/">
          <Button>Go to dashboard</Button>
        </Link>
      }
    />
  );
}
