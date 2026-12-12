module Api
  class PasswordsController < ApplicationController
    def update
      unless current_user.authenticate(password_params[:current_password].to_s)
        render json: { errors: [ "Current password is incorrect" ] }, status: :unprocessable_entity
        return
      end

      if password_params[:password].blank?
        render json: { errors: [ "New password can't be blank" ] }, status: :unprocessable_entity
        return
      end

      if current_user.update(
        password: password_params[:password],
        password_confirmation: password_params[:password_confirmation]
      )
        # Invalidate any older sessions on other devices when password changes
        current_user.sessions.where.not(id: current_session.id).delete_all
        render json: { message: "Password updated" }
      else
        render json: { errors: current_user.errors.full_messages }, status: :unprocessable_entity
      end
    end

    private

    def password_params
      params.require(:password).permit(:current_password, :password, :password_confirmation)
    end
  end
end
