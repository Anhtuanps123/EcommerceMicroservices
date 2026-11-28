-- Thu hồi JWT cũ khi đổi/reset mật khẩu, đổi role (9.5j)
ALTER TABLE "User" ADD COLUMN "sessionVersion" INTEGER NOT NULL DEFAULT 0;
