module Api
  module Admin
    class UsersController < ApplicationController
      before_action :require_admin!
      before_action :set_target_user, only: [ :destroy, :reinvite ]

      def index
        users = User.order(:created_at, :id)
        render json: { users: AdminUserSerializer.collection(users) }
      end

      def create
        attrs = user_params.to_h
        invite_mode = attrs["password"].blank?
        attrs["password"] = SecureRandom.base58(32) if invite_mode

        user = User.new(attrs)
        raw_invite_token = nil

        ActiveRecord::Base.transaction do
          if user.save
            user.settings_record
            raw_invite_token = user.issue_invite! if invite_mode
          else
            raise ActiveRecord::Rollback
          end
        end

        if user.persisted?
          render json: {
            user: AdminUserSerializer.call(user),
            invite_token: raw_invite_token
          }, status: :created
        else
          render json: { errors: user.errors.full_messages }, status: :unprocessable_entity
        end
      end

      def reinvite
        raw_invite_token = @target_user.issue_invite!
        render json: {
          user: AdminUserSerializer.call(@target_user),
          invite_token: raw_invite_token
        }
      end

      def destroy
        if @target_user.id == current_user.id
          render json: { errors: [ "You cannot delete your own account" ] }, status: :unprocessable_entity
          return
        end

        @target_user.destroy!
        head :no_content
      end

      private

      def require_admin!
        return if current_user.admin?

        render json: { errors: [ "Admin access required" ] }, status: :forbidden
      end

      def set_target_user
        @target_user = User.find(params[:id])
      rescue ActiveRecord::RecordNotFound
        render json: { errors: [ "User not found" ] }, status: :not_found
      end

      def user_params
        params.require(:user).permit(:name, :email, :password, :admin)
      end
    end
  end
end
