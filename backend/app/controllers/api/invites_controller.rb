module Api
  class InvitesController < ApplicationController
    skip_before_action :authenticate_user!
    before_action :set_invited_user

    def show
      render json: {
        invite: {
          name: @invited_user.name,
          email: @invited_user.email,
          expires_at: @invited_user.invite_expires_at
        }
      }
    end

    def accept
      password = accept_params[:password].to_s
      password_confirmation = accept_params[:password_confirmation].to_s

      if password.blank?
        render json: { errors: [ "Password can't be blank" ] }, status: :unprocessable_entity
        return
      end

      accepted = false
      raw_session_token = nil

      ActiveRecord::Base.transaction do
        if @invited_user.update(
          password: password,
          password_confirmation: password_confirmation,
          invite_token_digest: nil,
          invite_expires_at: nil,
          invite_accepted_at: Time.current
        )
          @invited_user.settings_record
          _, raw_session_token = Session.issue_for(@invited_user, user_agent: request.user_agent)
          accepted = true
        else
          raise ActiveRecord::Rollback
        end
      end

      if accepted
        render json: {
          token: raw_session_token,
          user: serialize_user(@invited_user)
        }
      else
        render json: { errors: @invited_user.errors.full_messages }, status: :unprocessable_entity
      end
    end

    private

    def set_invited_user
      @invited_user = User.find_by_invite_token(params[:token])
      return if @invited_user

      render json: {
        errors: [ "This invite link is invalid or has expired. Ask your admin for a new one." ]
      }, status: :not_found
    end

    def accept_params
      params.require(:invite).permit(:password, :password_confirmation)
    end
  end
end
