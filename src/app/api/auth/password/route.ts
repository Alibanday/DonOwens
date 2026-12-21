import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { fail, handleApiError, ok } from "@/lib/api";
import { changePasswordSchema } from "@/lib/validations/auth";

export async function POST(request: Request) {
  try {
    const session = await requireAdmin();
    if (!session) return fail("Unauthorized", 401);

    const body = await request.json();
    const { currentPassword, newPassword } = changePasswordSchema.parse(body);

    const user = await prisma.user.findUnique({ where: { id: session.userId } });
    if (!user) return fail("User not found.", 404);

    const matches = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!matches) {
      return fail("Your current password is incorrect.", 400);
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash },
    });

    return ok({ message: "Password updated successfully." });
  } catch (err) {
    return handleApiError(err);
  }
}
