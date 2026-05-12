import Link from "next/link";
import { Card, CardHeader, CardFooter } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { RemoveStudentDialog } from "@/components/roster/remove-student-dialog";

interface StudentCardProps {
  studentId: string;
  name: string;
  email: string;
  image: string | null;
}

export function StudentCard({ studentId, name, email, image }: StudentCardProps) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-3">
          <Avatar>
            {image && <AvatarImage src={image} alt={name} />}
            <AvatarFallback>{name.charAt(0).toUpperCase()}</AvatarFallback>
          </Avatar>
          <div className="flex flex-col min-w-0">
            <Link
              href={`/dashboard/students/${studentId}`}
              className="text-sm font-medium text-foreground hover:underline truncate"
            >
              {name}
            </Link>
            <span className="text-sm text-muted-foreground truncate">{email}</span>
          </div>
        </div>
      </CardHeader>
      <CardFooter>
        <RemoveStudentDialog studentId={studentId} studentName={name} />
      </CardFooter>
    </Card>
  );
}
